/** Layer 3: incidents and reviews. */
import * as staffApi from "../api/staff.api.js";

export const reportIncident = (payload) => staffApi.reportIncident(payload);
export const myIncidents = () => staffApi.myIncidents();
export const adminIncidents = (filters) => staffApi.adminIncidents(filters);
export const updateIncident = (id, patch) => staffApi.updateIncident(id, patch);

export const listReviews = () => staffApi.reviews();
export const saveReview = (rating, text) => staffApi.saveReview({ rating, text });
export const deleteReview = () => staffApi.deleteReview();
