/** Near Me depends on outside map servers and an empty community list, so it does not exist until switched on here and in the API. */
export const NEAR_ME = process.env.NEXT_PUBLIC_NEAR_ME === "1"
