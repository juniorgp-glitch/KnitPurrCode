/** Classroom section: Exam practice — self-check mock exams (students) and class results (teachers). */
import { icon } from "../../../components/icons.js";
import { runQuiz } from "../../../components/quiz.js";
import { toast } from "../../../components/toast.js";
import { Badge, ProgressBar } from "../../../components/ui.js";
import { t } from "../../../i18n/index.js";
import { getExams, saveExamAttempt } from "../../../services/coursework.service.js";
import { html, render } from "../../../utils/dom.js";
import { Empty, SectionHeader } from "./shared.js";

export async function renderExam(el, ctx) {
  const { course, user, isTeacher, classroom } = ctx;
  const exams = await getExams(course.id, user, classroom.students);

  const list = () =>
    render(
      el,
      html`${SectionHeader({ id: "exam", title: t("ws.nav.exam"), subtitle: isTeacher ? t("exam.subtitleTeacher") : t("exam.subtitle") })}
      ${exams.length
        ? html`<div class="grid grid--2">${exams.map((e) => html`<article class="card exam-card">
            <span class="card__icon">${icon("exam")}</span>
            <h3>${e.title}</h3>
            <p class="muted small">${e.description}</p>
            <div class="activity__meta">
              ${Badge(t("exam.questions", { count: e.questions.length }), "plain")}
              ${Badge(t("content.minutes", { count: e.minutes }), "plain")}
              ${!isTeacher && e.mine ? Badge(t("exam.lastScore", { score: e.mine.score, total: e.mine.total }), e.mine.score / e.mine.total >= 0.5 ? "ok" : "warn") : ""}
            </div>
            ${isTeacher
              ? html`<div class="exam-card__stats">
                  <div class="progress-label"><span>${t("exam.average")}</span><span>${e.average === null ? "—" : `${e.average}%`}</span></div>
                  ${ProgressBar(e.average ?? 0)}
                  <p class="small muted">${t("exam.attempts", { count: e.attemptsCount, total: classroom.students.length })}</p>
                </div>`
              : html`<button type="button" class="btn btn--primary btn--sm" data-start-exam="${e.id}">${icon("play")} ${e.mine ? t("exam.retry") : t("exam.start")}</button>`}
          </article>`)}</div>`
        : Empty({ text: t("exam.empty"), mood: "thinking" })}`,
    );

  list();

  el.onclick = (event) => {
    const start = event.target.closest("[data-start-exam]");
    if (!start) return;
    const exam = exams.find((e) => e.id === start.dataset.startExam);
    runQuiz(el, exam, {
      async onFinish(score, total) {
        await saveExamAttempt(exam.id, user, score, total);
        exam.mine = { score, total };
        toast(t("exam.saved"));
      },
      onExit: () => {
        renderExam(el, ctx);
      },
    });
  };
}
