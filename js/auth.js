/**
 * Alfa K Developer Group — Team & Owner Authentication
 * Supports multi-member Team Accounts with roles: owner | editor | support.
 * Uses Web Crypto API PBKDF2-SHA256 with per-member random salt and session expiry.
 * NOTE: For multi-device public production hosting, pair with server-side auth
 * (e.g. Cloudflare Access, Netlify Identity, or Supabase Auth). See README.md.
 */
window.AlfaKAuth = (function () {
  var LEGACY_CREDS_KEY = "alfak_admin_creds_v1";
  var MEMBERS_KEY = "alfak_team_members_v1";
  var SESSION_KEY = "alfak_admin_session_v1";
  var ITERATIONS = 120000;
  var VALID_ROLES = ["owner", "leader", "editor", "support"];

  function toHex(buffer) {
    var bytes = new Uint8Array(buffer);
    var out = "";
    for (var i = 0; i < bytes.length; i++) {
      out += ("0" + bytes[i].toString(16)).slice(-2);
    }
    return out;
  }

  function fromHex(hex) {
    var len = hex.length / 2;
    var out = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      out[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return out;
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  function deriveHash(password, saltHex, iterations) {
    var enc = new TextEncoder();
    var saltBytes = fromHex(saltHex);
    return crypto.subtle
      .importKey("raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveBits"])
      .then(function (key) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", salt: saltBytes, iterations: iterations || ITERATIONS, hash: "SHA-256" },
          key,
          256
        );
      })
      .then(toHex);
  }

  function hasWebCrypto() {
    return Boolean(window.crypto && window.crypto.subtle);
  }

  function readMembers() {
    try {
      var raw = localStorage.getItem(MEMBERS_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
      // Seamless migration from single-owner format if present
      var leg = localStorage.getItem(LEGACY_CREDS_KEY);
      if (leg) {
        var c = JSON.parse(leg);
        if (c && c.email && c.salt && c.hash) {
          var migrated = [{
            id: "member-owner-1",
            name: "Website Owner",
            email: String(c.email).toLowerCase(),
            role: "owner",
            active: true,
            salt: c.salt,
            hash: c.hash,
            iterations: c.iterations || ITERATIONS,
            createdAt: c.createdAt || new Date().toISOString()
          }];
          localStorage.setItem(MEMBERS_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  function writeMembers(list) {
    localStorage.setItem(MEMBERS_KEY, JSON.stringify(list));
  }

  function sanitizeMember(m) {
    return {
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role,
      active: m.active !== false,
      createdAt: m.createdAt,
      lastLoginAt: m.lastLoginAt || ""
    };
  }

  function isConfigured() {
    return readMembers().length > 0;
  }

  function listMembers() {
    return readMembers().map(sanitizeMember);
  }

  function createSession(member) {
    var mins = (window.ALFAK_CONFIG && window.ALFAK_CONFIG.adminSessionMinutes) || 120;
    var token = toHex(crypto.getRandomValues(new Uint8Array(16)));
    var session = {
      id: member.id,
      name: member.name || member.email,
      email: member.email,
      role: member.role || "owner",
      token: token,
      expiresAt: Date.now() + mins * 60 * 1000
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  function getSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.expiresAt || Date.now() > s.expiresAt) {
        sessionStorage.removeItem(SESSION_KEY);
        return null;
      }
      return s;
    } catch (e) {
      return null;
    }
  }

  function isAuthenticated() {
    return Boolean(getSession());
  }

  function hasRole(allowedRoles) {
    var s = getSession();
    if (!s) return false;
    return allowedRoles.indexOf(s.role) !== -1;
  }

  function setupOwner(nameOrEmail, maybeEmailOrPassword, maybePassword) {
    var name, email, password;
    if (arguments.length === 2) {
      name = "Website Owner";
      email = nameOrEmail;
      password = maybeEmailOrPassword;
    } else {
      name = String(nameOrEmail || "Website Owner").trim() || "Website Owner";
      email = maybeEmailOrPassword;
      password = maybePassword;
    }
    if (!hasWebCrypto()) {
      return Promise.reject(new Error("Web Crypto API is required (use HTTPS or localhost)."));
    }
    var cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || cleanEmail.indexOf("@") === -1) {
      return Promise.reject(new Error("Please enter a valid owner email address."));
    }
    if (!password || password.length < 8) {
      return Promise.reject(new Error("Password must be at least 8 characters long."));
    }
    var saltHex = toHex(crypto.getRandomValues(new Uint8Array(16)));
    return deriveHash(password, saltHex, ITERATIONS).then(function (hashHex) {
      var member = {
        id: "mbr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
        name: name,
        email: cleanEmail,
        role: "owner",
        active: true,
        salt: saltHex,
        hash: hashHex,
        iterations: ITERATIONS,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      };
      writeMembers([member]);
      return createSession(member);
    });
  }

  function login(email, password) {
    if (!hasWebCrypto()) {
      return Promise.reject(new Error("Web Crypto API is required (use HTTPS or localhost)."));
    }
    var members = readMembers();
    if (!members.length) {
      return Promise.reject(new Error("No team accounts exist yet. Complete Initial Owner Setup first."));
    }
    var cleanEmail = String(email || "").trim().toLowerCase();
    var idx = members.findIndex(function (m) {
      return m.email === cleanEmail;
    });
    if (idx === -1) {
      return Promise.reject(new Error("Invalid email or password."));
    }
    var member = members[idx];
    if (member.active === false) {
      return Promise.reject(new Error("This team account has been disabled. Contact the Owner."));
    }
    return deriveHash(password || "", member.salt, member.iterations).then(function (hashHex) {
      if (!constantTimeEqual(hashHex, member.hash)) {
        throw new Error("Invalid email or password.");
      }
      member.lastLoginAt = new Date().toISOString();
      members[idx] = member;
      writeMembers(members);
      return createSession(member);
    });
  }

  function addMember(data) {
    if (!hasRole(["owner"])) {
      return Promise.reject(new Error("Only the Owner can add team members."));
    }
    if (!hasWebCrypto()) {
      return Promise.reject(new Error("Web Crypto API is required."));
    }
    var name = String(data.name || "").trim();
    var email = String(data.email || "").trim().toLowerCase();
    var role = VALID_ROLES.indexOf(data.role) >= 0 ? data.role : "editor";
    var password = String(data.password || "");
    if (!name) return Promise.reject(new Error("Member name is required."));
    if (!email || email.indexOf("@") === -1) return Promise.reject(new Error("Valid email address is required."));
    if (password.length < 8) return Promise.reject(new Error("Temporary password must be at least 8 characters."));
    var members = readMembers();
    if (members.some(function (m) { return m.email === email; })) {
      return Promise.reject(new Error("A team member with this email already exists."));
    }
    var saltHex = toHex(crypto.getRandomValues(new Uint8Array(16)));
    return deriveHash(password, saltHex, ITERATIONS).then(function (hashHex) {
      var member = {
        id: "mbr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
        name: name,
        email: email,
        role: role,
        active: true,
        salt: saltHex,
        hash: hashHex,
        iterations: ITERATIONS,
        createdAt: new Date().toISOString(),
        lastLoginAt: ""
      };
      members.push(member);
      writeMembers(members);
      return sanitizeMember(member);
    });
  }

  function updateMemberRole(memberId, role) {
    if (!hasRole(["owner"])) throw new Error("Only the Owner can update roles.");
    if (VALID_ROLES.indexOf(role) === -1) throw new Error("Invalid role.");
    var session = getSession();
    if (session && session.id === memberId && role !== "owner") {
      throw new Error("You cannot demote your own active Owner account.");
    }
    var members = readMembers();
    var target = members.find(function (m) { return m.id === memberId; });
    if (!target) throw new Error("Team member not found.");
    target.role = role;
    writeMembers(members);
    return sanitizeMember(target);
  }

  function toggleMemberActive(memberId) {
    if (!hasRole(["owner"])) throw new Error("Only the Owner can suspend or activate accounts.");
    var session = getSession();
    if (session && session.id === memberId) {
      throw new Error("You cannot disable your own active account.");
    }
    var members = readMembers();
    var target = members.find(function (m) { return m.id === memberId; });
    if (!target) throw new Error("Team member not found.");
    target.active = target.active === false ? true : false;
    writeMembers(members);
    return sanitizeMember(target);
  }

  function deleteMember(memberId) {
    if (!hasRole(["owner"])) throw new Error("Only the Owner can remove team members.");
    var session = getSession();
    if (session && session.id === memberId) {
      throw new Error("You cannot delete your own active account.");
    }
    var members = readMembers().filter(function (m) { return m.id !== memberId; });
    writeMembers(members);
    return members.map(sanitizeMember);
  }

  function resetMemberPassword(memberId, newPassword) {
    if (!hasRole(["owner"])) {
      return Promise.reject(new Error("Only the Owner can reset member passwords."));
    }
    if (!newPassword || newPassword.length < 8) {
      return Promise.reject(new Error("New password must be at least 8 characters."));
    }
    var members = readMembers();
    var target = members.find(function (m) { return m.id === memberId; });
    if (!target) return Promise.reject(new Error("Team member not found."));
    var nextSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    return deriveHash(newPassword, nextSalt, ITERATIONS).then(function (nextHash) {
      target.salt = nextSalt;
      target.hash = nextHash;
      target.iterations = ITERATIONS;
      writeMembers(members);
      return true;
    });
  }

  function changePassword(currentPassword, newPassword) {
    var session = getSession();
    if (!session) return Promise.reject(new Error("Please sign in first."));
    if (!newPassword || newPassword.length < 8) {
      return Promise.reject(new Error("New password must be at least 8 characters."));
    }
    var members = readMembers();
    var target = members.find(function (m) { return m.id === session.id || m.email === session.email; });
    if (!target) return Promise.reject(new Error("Account not found."));
    return deriveHash(currentPassword || "", target.salt, target.iterations).then(function (hashHex) {
      if (!constantTimeEqual(hashHex, target.hash)) {
        throw new Error("Current password is incorrect.");
      }
      var nextSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      return deriveHash(newPassword, nextSalt, ITERATIONS).then(function (nextHash) {
        target.salt = nextSalt;
        target.hash = nextHash;
        target.iterations = ITERATIONS;
        target.updatedAt = new Date().toISOString();
        writeMembers(members);
        return true;
      });
    });
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function roleLabel(role) {
    if (role === "owner") return "Owner";
    if (role === "leader") return "Team Leader";
    if (role === "editor") return "Editor";
    if (role === "support") return "Support";
    return "Member";
  }

  return {
    isConfigured: isConfigured,
    isAuthenticated: isAuthenticated,
    getSession: getSession,
    hasRole: hasRole,
    listMembers: listMembers,
    setupOwner: setupOwner,
    login: login,
    addMember: addMember,
    updateMemberRole: updateMemberRole,
    toggleMemberActive: toggleMemberActive,
    deleteMember: deleteMember,
    resetMemberPassword: resetMemberPassword,
    changePassword: changePassword,
    logout: logout,
    roleLabel: roleLabel
  };
})();
