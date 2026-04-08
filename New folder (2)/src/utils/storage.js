const path = require("path");

const { ApiError } = require("../lib/api-error");

function createStoragePath(prefix, originalName) {
  const extension = path.extname(originalName || "").toLowerCase();
  const safeExtension = extension ? extension.replace(/[^a-z0-9.]/g, "") : "";
  return `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExtension}`;
}

async function uploadPublicAsset(storage, bucket, prefix, file) {
  const storagePath = createStoragePath(prefix, file.originalname);
  const { error } = await storage.from(bucket).upload(storagePath, file.buffer, {
    contentType: file.mimetype,
    upsert: false
  });

  if (error) {
    throw new ApiError(500, "STORAGE_UPLOAD_FAILED", error.message);
  }

  const { data } = storage.from(bucket).getPublicUrl(storagePath);

  return {
    url: data.publicUrl,
    path: storagePath,
    bucket
  };
}

function extractStoragePath(publicUrl, bucket) {
  if (!publicUrl) {
    return null;
  }

  const marker = `/object/public/${bucket}/`;
  const index = publicUrl.indexOf(marker);

  if (index === -1) {
    return null;
  }

  return publicUrl.slice(index + marker.length);
}

async function removePublicAsset(storage, bucket, publicUrl) {
  const storagePath = extractStoragePath(publicUrl, bucket);

  if (!storagePath) {
    return;
  }

  const { error } = await storage.from(bucket).remove([storagePath]);

  if (error) {
    throw new ApiError(500, "STORAGE_DELETE_FAILED", error.message);
  }
}

module.exports = {
  uploadPublicAsset,
  extractStoragePath,
  removePublicAsset
};
