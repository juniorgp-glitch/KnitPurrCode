/** Layer 3: schools and academies. */
import * as centersApi from "../api/centers.api.js";

export const CENTER_TYPE_LABEL = { school: "Escuela / instituto", academy: "Academia" };

export const listCenters = () => centersApi.listCenters();
export const getCenter = (id) => centersApi.getCenter(id);

/** Demo only: lets visitors see valid centre codes. Removed when real centres exist. */
export const listDemoCenterCodes = () => centersApi.listDemoCenterCodes();
