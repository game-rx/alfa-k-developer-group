/**
 * Safe utilities, URL validators, YouTube parser & IndexedDB media storage
 * Supports storing owner-uploaded logos/screenshots/posters cleanly without blowing localStorage limits.
 */
window.AlfaKUtils = (function () {
  var DB_NAME = "alfak_media_db_v1";
  var STORE_NAME = "assets";
  var dbPromise = null;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
  }

  function generateId(prefix) {
    var rand = Math.random().toString(36).slice(2, 8);
    return (prefix || "item") + "-" + Date.now().toString(36) + "-" + rand;
  }

  function sanitizeUrl(raw, allowIdb) {
    if (!raw || typeof raw !== "string") return "";
    var url = raw.trim();
    if (!url) return "";
    if (allowIdb && (url.indexOf("idb:") === 0 || url.indexOf("idb-apk:") === 0)) return url;
    if (url.indexOf("data:image/") === 0) return url;
    // Allow safe relative asset paths (e.g. assets/images/...)
    if (/^[a-zA-Z0-9_\-./]+$/.test(url) && url.indexOf("..") === -1 && url.indexOf("//") !== 0) {
      return url;
    }
    try {
      var parsed = new URL(url, window.location.origin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
      return "";
    } catch (e) {
      return "";
    }
  }

  function parseYouTubeId(input) {
    if (!input || typeof input !== "string") return "";
    var raw = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    try {
      var u = new URL(raw);
      var host = u.hostname.replace(/^www\./, "").toLowerCase();
      if (host === "youtu.be") {
        var id = u.pathname.replace(/^\//, "").split("/")[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : "";
      }
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        if (u.searchParams.get("v")) {
          var v = u.searchParams.get("v");
          return /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : "";
        }
        var parts = u.pathname.split("/").filter(Boolean);
        var idx = parts.findIndex(function (p) {
          return p === "embed" || p === "shorts" || p === "live";
        });
        if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
          return parts[idx + 1];
        }
      }
    } catch (e) {
      return "";
    }
    return "";
  }

  function formatDate(iso) {
    if (!iso) return "TBA";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    try {
      return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    } catch (e) {
      return iso;
    }
  }

  function isEmailConfigured(email) {
    return Boolean(email && email.indexOf("@") > 0 && email.indexOf("[ADD") === -1);
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB not supported"));
        return;
      }
      var req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function (evt) {
        var db = evt.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = function () {
        resolve(req.result);
      };
      req.onerror = function () {
        reject(req.error);
      };
    });
    return dbPromise;
  }

  function compressImageFile(file, maxWidth, quality) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Could not read image file."));
      };
      reader.onload = function () {
        var src = reader.result;
        // Skip rasterizing SVGs
        if (file.type === "image/svg+xml") {
          resolve(src);
          return;
        }
        var img = new Image();
        img.onerror = function () {
          resolve(src);
        };
        img.onload = function () {
          var limit = maxWidth || 1400;
          var scale = img.width > limit ? limit / img.width : 1;
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          try {
            var mime = file.type === "image/png" ? "image/png" : "image/jpeg";
            var out = canvas.toDataURL(mime, quality || 0.84);
            resolve(out);
          } catch (e) {
            resolve(src);
          }
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });
  }

  function saveUploadedImage(file, maxWidth) {
    var allowed = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];
    if (!file || allowed.indexOf(file.type) === -1) {
      return Promise.reject(new Error("Please choose a valid image file (PNG, JPG, WebP, GIF, or SVG)."));
    }
    if (file.size > 10 * 1024 * 1024) {
      return Promise.reject(new Error("Image is larger than 10 MB. Please choose a smaller image."));
    }
    return compressImageFile(file, maxWidth || 1400, 0.85).then(function (dataUrl) {
      var id = generateId("img");
      return openDb()
        .then(function (db) {
          return new Promise(function (resolve, reject) {
            var tx = db.transaction(STORE_NAME, "readwrite");
            tx.objectStore(STORE_NAME).put({ id: id, dataUrl: dataUrl, name: file.name, createdAt: Date.now() });
            tx.oncomplete = function () {
              resolve("idb:" + id);
            };
            tx.onerror = function () {
              reject(tx.error);
            };
          });
        })
        .catch(function () {
          // Fallback to inline data URL if IndexedDB is unavailable
          return dataUrl;
        });
    });
  }

  function formatFileSize(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + " B";
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + " KB";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  function computeSha256(file) {
    if (!window.crypto || !window.crypto.subtle || !file || !file.arrayBuffer) {
      return Promise.resolve("");
    }
    return file.arrayBuffer().then(function (buf) {
      return window.crypto.subtle.digest("SHA-256", buf);
    }).then(function (hashBuf) {
      var bytes = new Uint8Array(hashBuf);
      var out = "";
      for (var i = 0; i < bytes.length; i++) {
        out += ("0" + bytes[i].toString(16)).slice(-2);
      }
      return out;
    }).catch(function () {
      return "";
    });
  }

  function saveUploadedApk(file) {
    if (!file) {
      return Promise.reject(new Error("Please select an APK file."));
    }
    var name = String(file.name || "");
    if (!/\.apk$/i.test(name)) {
      return Promise.reject(new Error("Only Android .apk files are allowed here."));
    }
    if (file.size > 200 * 1024 * 1024) {
      return Promise.reject(new Error("File is over 200 MB. Use the GitHub Releases uploader below for large APKs (up to 2 GB)."));
    }
    var id = generateId("apk");
    var sizeText = formatFileSize(file.size);
    return computeSha256(file).then(function (sha256) {
      return openDb().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put({
            id: id,
            kind: "apk",
            blob: file,
            name: name,
            size: file.size,
            sizeText: sizeText,
            sha256: sha256,
            createdAt: Date.now()
          });
          tx.oncomplete = function () {
            resolve({
              ref: "idb-apk:" + id,
              fileName: name,
              sizeBytes: file.size,
              sizeText: sizeText,
              sha256: sha256
            });
          };
          tx.onerror = function () {
            reject(tx.error || new Error("Could not store APK in browser storage."));
          };
        });
      });
    });
  }

  function getStoredApk(ref) {
    if (!ref || ref.indexOf("idb-apk:") !== 0) {
      return Promise.resolve(null);
    }
    var id = ref.slice(8);
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, "readonly");
        var req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = function () {
          resolve(req.result || null);
        };
        req.onerror = function () {
          resolve(null);
        };
      });
    }).catch(function () {
      return null;
    });
  }

  function deleteStoredAsset(ref) {
    if (!ref) return Promise.resolve();
    var id = ref.indexOf("idb-apk:") === 0 ? ref.slice(8) : (ref.indexOf("idb:") === 0 ? ref.slice(4) : "");
    if (!id) return Promise.resolve();
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { resolve(); };
      });
    }).catch(function () {});
  }

  function resolveMediaUrl(ref) {
    if (!ref) return Promise.resolve("");
    if (ref.indexOf("idb:") !== 0) {
      return Promise.resolve(sanitizeUrl(ref, false));
    }
    var id = ref.slice(4);
    return openDb()
      .then(function (db) {
        return new Promise(function (resolve) {
          var tx = db.transaction(STORE_NAME, "readonly");
          var req = tx.objectStore(STORE_NAME).get(id);
          req.onsuccess = function () {
            resolve(req.result ? req.result.dataUrl : "");
          };
          req.onerror = function () {
            resolve("");
          };
        });
      })
      .catch(function () {
        return "";
      });
  }

  function hydrateMediaElements(root) {
    var scope = root || document;
    var imgs = scope.querySelectorAll("img[data-media-ref]");
    Array.prototype.forEach.call(imgs, function (img) {
      var ref = img.getAttribute("data-media-ref");
      if (!ref) return;
      resolveMediaUrl(ref).then(function (url) {
        if (url) {
          img.src = url;
          img.removeAttribute("data-media-ref");
        }
      });
    });
  }

  return {
    escapeHtml: escapeHtml,
    slugify: slugify,
    generateId: generateId,
    sanitizeUrl: sanitizeUrl,
    parseYouTubeId: parseYouTubeId,
    formatDate: formatDate,
    formatFileSize: formatFileSize,
    computeSha256: computeSha256,
    isEmailConfigured: isEmailConfigured,
    saveUploadedImage: saveUploadedImage,
    saveUploadedApk: saveUploadedApk,
    getStoredApk: getStoredApk,
    deleteStoredAsset: deleteStoredAsset,
    resolveMediaUrl: resolveMediaUrl,
    hydrateMediaElements: hydrateMediaElements
  };
})();
