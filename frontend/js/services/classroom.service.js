/** Layer 3: builds classroom view models for students and teachers. */
import * as classroomsApi from "../api/classrooms.api.js";

export const STATUS = {
  not_started: { label: "Sin empezar", tone: "" },
  in_progress: { label: "En curso", tone: "info" },
  stuck: { label: "Atascado/a", tone: "warn" },
  completed: { label: "Completada", tone: "ok" },
};

export const DIFFICULTY = { 1: "Fácil", 2: "Media", 3: "Reto" };

function statusOf(progressRows, activityId, studentId) {
  return progressRows.find((p) => p.activityId === activityId && p.studentId === studentId)?.status ?? "not_started";
}

/** Overall state of a student in a classroom: stuck wins, then all done, then any progress. */
function currentStatus(statuses) {
  if (statuses.includes("stuck")) return "stuck";
  if (statuses.length && statuses.every((s) => s === "completed")) return "completed";
  if (statuses.some((s) => s === "in_progress" || s === "completed")) return "in_progress";
  return "not_started";
}

function percent(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

/** Dashboard: every course of the user with progress summary. */
export async function getDashboard(user) {
  const courses = await classroomsApi.listCoursesForUser(user);
  const courseIds = courses.map((c) => c.id);
  const activities = await classroomsApi.listActivities(courseIds);
  const activityIds = activities.map((a) => a.id);
  const progress = await classroomsApi.listProgress(activityIds, user.role === "student" ? user.id : null);
  const teachers = await classroomsApi.listUsers([...new Set(courses.map((c) => c.teacherId))]);

  const cards = courses.map((course) => {
    const courseActivities = activities.filter((a) => a.courseId === course.id);
    const teacher = teachers.find((t) => t.id === course.teacherId);

    if (user.role === "teacher") {
      const cells = course.studentIds.length * courseActivities.length;
      const done = progress.filter((p) => p.status === "completed" && courseActivities.some((a) => a.id === p.activityId)).length;
      const stuckStudents = new Set(
        progress
          .filter((p) => p.status === "stuck" && courseActivities.some((a) => a.id === p.activityId))
          .map((p) => p.studentId),
      );
      return {
        ...course,
        teacher,
        activityCount: courseActivities.length,
        studentCount: course.studentIds.length,
        progress: percent(done, cells),
        stuckCount: stuckStudents.size,
      };
    }

    const completed = courseActivities.filter((a) => statusOf(progress, a.id, user.id) === "completed").length;
    return {
      ...course,
      teacher,
      activityCount: courseActivities.length,
      completedCount: completed,
      progress: percent(completed, courseActivities.length),
    };
  });

  const upcoming =
    user.role === "student"
      ? activities
          .map((a) => ({ ...a, status: statusOf(progress, a.id, user.id), course: courses.find((c) => c.id === a.courseId) }))
          .filter((a) => a.status !== "completed")
          .sort((a, b) => a.dueInDays - b.dueInDays)
      : [];

  const stats =
    user.role === "teacher"
      ? {
          courses: cards.length,
          students: new Set(courses.flatMap((c) => c.studentIds)).size,
          activities: activities.length,
          stuck: cards.reduce((sum, c) => sum + c.stuckCount, 0),
        }
      : {
          courses: cards.length,
          completed: cards.reduce((sum, c) => sum + c.completedCount, 0),
          pending: upcoming.length,
          progress: percent(
            cards.reduce((sum, c) => sum + c.completedCount, 0),
            cards.reduce((sum, c) => sum + c.activityCount, 0),
          ),
        };

  return { courses: cards, upcoming, stats };
}

/** Detail of one classroom: activities, people and (for teachers) a progress matrix. */
export async function getClassroom(courseId, user) {
  const course = await classroomsApi.getCourse(courseId, user);
  const activities = (await classroomsApi.listActivities([course.id])).sort((a, b) => a.dueInDays - b.dueInDays);
  const progress = await classroomsApi.listProgress(
    activities.map((a) => a.id),
    user.role === "student" ? user.id : null,
  );
  const people = await classroomsApi.listUsers([course.teacherId, ...course.studentIds]);
  const teacher = people.find((p) => p.id === course.teacherId);
  const students = people.filter((p) => p.id !== course.teacherId).sort((a, b) => a.name.localeCompare(b.name, "es"));

  const activityRows = activities.map((activity) => {
    if (user.role === "teacher") {
      const statuses = students.map((s) => statusOf(progress, activity.id, s.id));
      return {
        ...activity,
        completed: statuses.filter((s) => s === "completed").length,
        stuck: statuses.filter((s) => s === "stuck").length,
        total: students.length,
      };
    }
    return { ...activity, status: statusOf(progress, activity.id, user.id) };
  });

  const studentRows =
    user.role === "teacher"
      ? students.map((student) => {
          const statuses = activities.map((a) => statusOf(progress, a.id, student.id));
          const completed = statuses.filter((s) => s === "completed").length;
          return {
            ...student,
            completed,
            stuck: statuses.filter((s) => s === "stuck").length,
            progress: percent(completed, activities.length),
            current: currentStatus(statuses),
          };
        })
      : [];

  const myCompleted = activityRows.filter((a) => a.status === "completed").length;

  return {
    course,
    teacher,
    students,
    activities: activityRows,
    studentRows,
    progress: user.role === "teacher"
      ? percent(studentRows.reduce((s, r) => s + r.completed, 0), students.length * activities.length)
      : percent(myCompleted, activities.length),
  };
}

export async function startActivity(activityId, user) {
  return classroomsApi.setProgress(activityId, user.id, "in_progress");
}
