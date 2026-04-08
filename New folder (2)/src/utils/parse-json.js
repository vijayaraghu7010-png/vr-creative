const { ApiError } = require("../lib/api-error");

function parseJsonField(value, fallback, fieldName) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (_error) {
    throw new ApiError(400, "INVALID_JSON_FIELD", `Field "${fieldName}" must be valid JSON.`);
  }
}

module.exports = {
  parseJsonField
};
