/** Layer 3: schools, institutes and academies. */
import * as centersApi from "../api/centers.api.js";
import { CENTER_TYPES } from "../api/mock/centers.data.js";
import { t } from "../i18n/index.js";

export { CENTER_TYPES };
export const centerTypeLabel = (type) => t(`centerTypes.${type}`);

export const listCenters = () => centersApi.listCenters();
export const getCenter = (id) => centersApi.getCenter(id);

/** Demo only: lets visitors see valid centre codes. Removed when real centres exist. */
export const listDemoCenterCodes = () => centersApi.listDemoCenterCodes();
