/**
 * Layer 3: classroom view models (dashboard, calendar, classroom detail) for students and teachers.
 * The course catalogue (classes, schedule, assignments list) is demo content; progress comes
 * from real submissions stored in Supabase (/api/me/progress and the teacher overview).
 */
import * as classroomsApi from "../api/classrooms.api.js";
import * as staffApi from "../api/staff.api.js";
import { loc, t } from "../i18n/index.js";
import { myResults, resultStatus } from "./learning.service.js";

export const STATUS_TONE = { not_started: "", in_progress: "info", stuck: "warn", completed: "ok" };

export const statusLabel = (status) => t(`status.${status}`);
export const difficultyLabel = (level) => t(`difficulty.${level}`);

/** completed / stuck (3+ failed submissions) / in_progress / not_started */
function statusFromResult(result) {
  if (!result) return "not_started";
  if (result.passed) return "completed";
  if (result.attempts >= 3) return "stuck";
  return resultStatus(result);
}

function percent(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

/** Overall state of a student in a classroom: stuck wins, then all done, then any progress. */
function currentStatus(statuses) {
  if (statuses.includes("stuck")) return "stuck";
  if (statuses.length && statuses.every((s) => s === "completed")) return "completed";
  if (statuses.some((s) => s === "in_progress" || s === "completed")) return "in_progress";
  return "not_started";
}

/** Localize the content fields of a course / activity once, so components get plain strings. */
export function localizeCourse(course) {
  return { ...course, name: loc(course.name), concept: loc(course.concept), description: loc(course.description) };
}

export const localizeBlocks = (blocks = []) =>
  blocks.map((b) => ({ ...b, text: loc(b.text), value: loc(b.value), children: localizeBlocks(b.children) }));

export function localizeActivity(activity) {
  return {
    ...activity,
    title: loc(activity.title),
    concept: loc(activity.concept),
    description: loc(activity.description),
    blocks: localizeBlocks(activity.blocks),
  };
}

/** Results of every student of a course, from the teacher overview: Map studentId -> Map slug -> result. */
async function classResults(courseId) {
  try {
    const overview = await staffApi.classroomOverview(courseId);
    return new Map(overview.students.map((s) => [s.id, new Map(Object.entries(s.results))]));
  } catch {
    return new Map();
  }
}

/** Just the course (no progress): used by the solve page header. */
export async function getCourseInfo(courseId, user) {
  return localizeCourse(await classroomsApi.getCourse(courseId, user));
}

/** Dashboard: deadlines, classes and calendar events for the signed-in user. */
export async function getDashboard(user) {
  const courses = (await classroomsApi.listCoursesForUser(user)).map(localizeCourse);
  const courseIds = courses.map((c) => c.id);
  const isTeacher = user.role === "teacher";
  // Independent requests in parallel (the server ones are the slow part)
  const [rawActivities, teachers, mine, perCourseList] = await Promise.all([
    classroomsApi.listActivities(courseIds),
    classroomsApi.listUsers([...new Set(courses.map((c) => c.teacherId))]),
    isTeacher ? Promise.resolve({}) : myResults(),
    isTeacher ? Promise.all(courses.map(async (c) => [c.id, await classResults(c.id)])) : Promise.resolve([]),
  ]);
  const activities = rawActivities.map(localizeActivity);
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const perCourse = new Map(perCourseList);

  const statusOf = (activity, studentId) =>
    isTeacher ? statusFromResult(perCourse.get(activity.courseId)?.get(studentId)?.get(activity.exerciseId)) : statusFromResult(mine[activity.exerciseId]);

  const classes = courses.map((course) => {
    const list = activities.filter((a) => a.courseId === course.id);
    const teacher = teachers.find((tch) => tch.id === course.teacherId);
    if (isTeacher) {
      const statuses = course.studentIds.flatMap((s) => list.map((a) => statusOf(a, s)));
      const stuck = course.studentIds.filter((s) => list.some((a) => statusOf(a, s) === "stuck")).length;
      return { ...course, teacher, activityCount: list.length, studentCount: course.studentIds.length, progress: percent(statuses.filter((s) => s === "completed").length, statuses.length), stuckCount: stuck };
    }
    const completed = list.filter((a) => statusOf(a, user.id) === "completed").length;
    return { ...course, teacher, activityCount: list.length, completedCount: completed, progress: percent(completed, list.length) };
  });

  const deadlines = activities
    .map((a) => {
      const course = courseById.get(a.courseId);
      if (isTeacher) {
        const statuses = course.studentIds.map((s) => statusOf(a, s));
        return { ...a, course, submitted: statuses.filter((s) => s === "completed").length, stuck: statuses.filter((s) => s === "stuck").length, total: course.studentIds.length };
      }
      return { ...a, course, status: statusOf(a, user.id) };
    })
    .filter((a) => (isTeacher ? a.dueInDays >= -7 : a.status !== "completed"))
    .sort((a, b) => a.dueInDays - b.dueInDays);

  const stats = isTeacher
    ? {
        classes: classes.length,
        students: new Set(courses.flatMap((c) => c.studentIds)).size,
        stuck: classes.reduce((sum, c) => sum + c.stuckCount, 0),
      }
    : {
        classes: classes.length,
        pending: deadlines.length,
        progress: percent(
          classes.reduce((s, c) => s + c.completedCount, 0),
          classes.reduce((s, c) => s + c.activityCount, 0),
        ),
      };

  return { classes, deadlines, stats, events: buildEvents(courses, activities) };
}

/**
 * Calendar events: assignment deadlines plus weekly class sessions for ±6 weeks.
 * Returned as { date: "YYYY-MM-DD", type, title, course }.
 */
function buildEvents(courses, activities) {
  const events = activities.map((a) => ({
    date: a.dueAt.slice(0, 10),
    type: "deadline",
    title: a.title,
    course: courses.find((c) => c.id === a.courseId),
    href: `/classroom.html?id=${a.courseId}#assignments`,
  }));

  const start = new Date();
  start.setDate(start.getDate() - 42);
  for (let i = 0; i < 84; i++) {
    const day = new Date(start.getTime() + i * 86_400_000);
    const iso = (day.getDay() + 6) % 7 + 1;
    courses.forEach((course) => {
      if (course.schedule?.days.includes(iso)) {
        const localDay = new Date(day.getTime() - day.getTimezoneOffset() * 60_000);
        events.push({
          date: localDay.toISOString().slice(0, 10),
          type: "session",
          title: t("calendar.session", { time: course.schedule.time }),
          course,
          href: `/classroom.html?id=${course.id}`,
        });
      }
    });
  }
  return events;
}

/** Classroom detail: course, people, assignments with status and (teacher) progress matrix. */
export async function getClassroom(courseId, user) {
  const course = localizeCourse(await classroomsApi.getCourse(courseId, user));
  const isTeacher = user.role === "teacher";
  const [rawActivities, people, results, mine] = await Promise.all([
    classroomsApi.listActivities([course.id]),
    classroomsApi.listUsers([course.teacherId, ...course.studentIds]),
    isTeacher ? classResults(course.id) : Promise.resolve(null),
    isTeacher ? Promise.resolve(null) : myResults(),
  ]);
  const activities = rawActivities.map(localizeActivity).sort((a, b) => a.dueInDays - b.dueInDays);
  const teacher = people.find((p) => p.id === course.teacherId);
  const students = people.filter((p) => p.id !== course.teacherId).sort((a, b) => a.name.localeCompare(b.name));
  const statusOf = (activity, studentId) =>
    isTeacher ? statusFromResult(results.get(studentId)?.get(activity.exerciseId)) : statusFromResult(mine[activity.exerciseId]);

  const assignments = activities.map((activity) => {
    if (isTeacher) {
      const statuses = students.map((s) => ({ student: s, status: statusOf(activity, s.id) }));
      return {
        ...activity,
        statuses,
        completed: statuses.filter((s) => s.status === "completed").length,
        stuck: statuses.filter((s) => s.status === "stuck").length,
        total: students.length,
      };
    }
    return { ...activity, status: statusOf(activity, user.id) };
  });

  const studentRows = isTeacher
    ? students.map((student) => {
        const statuses = activities.map((a) => statusOf(a, student.id));
        const completed = statuses.filter((s) => s === "completed").length;
        return { ...student, completed, stuck: statuses.filter((s) => s === "stuck").length, progress: percent(completed, activities.length), current: currentStatus(statuses) };
      })
    : [];

  const myCompleted = assignments.filter((a) => a.status === "completed").length;
  return {
    course,
    teacher,
    students,
    assignments,
    studentRows,
    progress: isTeacher
      ? percent(studentRows.reduce((s, r) => s + r.completed, 0), students.length * activities.length)
      : percent(myCompleted, activities.length),
  };
}
