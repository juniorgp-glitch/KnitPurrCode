/** Layer 4 (data access): teacher supervision, incidents, admin panel and reviews. */
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "./http-client.js";

export const classroomOverview = (course) => apiGet(`/teacher/classrooms/${encodeURIComponent(course)}`);
export const liveSession = (id) => apiGet(`/teacher/sessions/${encodeURIComponent(id)}`);
export const studentHistory = (course, student, exercise) =>
  apiGet(`/teacher/classrooms/${encodeURIComponent(course)}/students/${encodeURIComponent(student)}/submissions${exercise ? `?exercise=${encodeURIComponent(exercise)}` : ""}`);

export const reportIncident = (payload) => apiPost("/incidents", payload);
export const myIncidents = () => apiGet("/incidents/mine");
export const adminIncidents = ({ status, category } = {}) => {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (category) params.set("category", category);
  const query = params.toString();
  return apiGet(`/admin/incidents${query ? `?${query}` : ""}`);
};
export const updateIncident = (id, patch) => apiPatch(`/admin/incidents/${Number(id)}`, patch);

export const reviews = () => apiGet("/reviews");
export const saveReview = (payload) => apiPut("/reviews/mine", payload);
export const deleteReview = () => apiDelete("/reviews/mine");
export const askClassAssistant = (course, question) => apiPost(`/teacher/classrooms/${encodeURIComponent(course)}/assistant`, { question });
export const onlineNow = () => apiGet("/teacher/online");
