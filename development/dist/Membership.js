// framer/Membership.tsx
import { addPropertyControls, ControlType, RenderTarget } from "framer";

// src/Portal.tsx
import { useEffect as useEffect3, useMemo, useState as useState3 } from "react";

// src/membership.ts
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, reload } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, connectFirestoreEmulator, doc as doc2, getDocFromServer as getDocFromServer2, setDoc as setDoc2, serverTimestamp as serverTimestamp2, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// src/workspaceApi.ts
import { collection, query, where, getDocsFromServer, getDocFromServer, addDoc, doc, setDoc, updateDoc, serverTimestamp, writeBatch, Timestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

// src/ids.ts
var idPattern = /^[a-zA-Z0-9_-]{1,128}$/;
function assertId(id) {
  if (!idPattern.test(id)) throw new Error("Invalid site or content identifier.");
}

// src/workspaceApi.ts
function workspaceApi(db, auth, siteId) {
  const site = doc(db, "sites", siteId);
  const ownId = () => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("Sign in first.");
    return uid;
  };
  const userCollection = (uid, name) => {
    assertId(uid);
    return collection(site, "members", uid, name);
  };
  const list = async (p) => (await getDocsFromServer(p)).docs.map((s) => ({ id: s.id, ...s.data() }));
  const times = () => ({ createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return {
    async profile() {
      const snap = await getDocFromServer(doc(site, "profiles", ownId()));
      return snap.exists() ? snap.data() : null;
    },
    async saveProfile(displayName) {
      const uid = ownId(), email = auth.currentUser?.email;
      if (!email) throw new Error("Email unavailable.");
      const target = doc(site, "profiles", uid);
      const snap = await getDocFromServer(target);
      if (snap.exists()) await updateDoc(target, { displayName, email, updatedAt: serverTimestamp() });
      else await setDoc(target, { displayName, email, ...times() });
    },
    async loadWorkspace() {
      const uid = ownId();
      const [forms, submissions, assignments, feedback] = await Promise.all([list(query(collection(site, "forms"), where("published", "==", true))), list(userCollection(uid, "submissions")), list(userCollection(uid, "assignments")), list(userCollection(uid, "feedback"))]);
      return { forms, submissions, assignments, feedback };
    },
    async submit(formId, responseText, status, id, structured) {
      assertId(formId);
      const uid = ownId(), path = userCollection(uid, "submissions");
      const values = { responseText, status, ...structured };
      if (id) {
        assertId(id);
        await updateDoc(doc(path, id), { ...values, updatedAt: serverTimestamp() });
        return id;
      }
      return (await addDoc(path, { formId, ...values, ...times() })).id;
    },
    async listMembers() {
      const [members, profiles] = await Promise.all([list(collection(site, "members")), list(collection(site, "profiles"))]);
      const byId = new Map(profiles.map((p) => [p.id, p]));
      return members.map((m) => ({ ...m, profile: byId.get(m.id) }));
    },
    async setMembership(uid, status, tier, expiresAt) {
      assertId(uid);
      await updateDoc(doc(site, "members", uid), { status, tier, expiresAt, updatedAt: serverTimestamp() });
    },
    async listMemberWork(uid) {
      const [submissions, assignments, feedback] = await Promise.all([list(userCollection(uid, "submissions")), list(userCollection(uid, "assignments")), list(userCollection(uid, "feedback"))]);
      return { submissions, assignments, feedback };
    },
    async review(uid, id) {
      assertId(id);
      await updateDoc(doc(userCollection(uid, "submissions"), id), { status: "reviewed", updatedAt: serverTimestamp() });
    },
    async addFeedback(uid, submissionId, message2) {
      assertId(submissionId);
      await addDoc(userCollection(uid, "feedback"), { submissionId, message: message2, ...times() });
    },
    async assign(uid, title, prompt, dueAt) {
      await addDoc(userCollection(uid, "assignments"), { title, prompt, dueAt: dueAt ? Timestamp.fromDate(dueAt) : null, status: "open", ...times() });
    },
    async updateAssignment(uid, id, status) {
      assertId(id);
      await updateDoc(doc(userCollection(uid, "assignments"), id), { status, updatedAt: serverTimestamp() });
    },
    async listForms() {
      return list(collection(site, "forms"));
    },
    async saveForm(id, form) {
      assertId(id);
      const target = doc(site, "forms", id);
      if ((await getDocFromServer(target)).exists()) await updateDoc(target, { ...form, updatedAt: serverTimestamp() });
      else await setDoc(target, { ...form, ...times() });
    },
    async listCatalog() {
      return list(collection(site, "catalog"));
    },
    async editContent(id) {
      assertId(id);
      const [m, b] = await Promise.all([getDocFromServer(doc(site, "catalog", id)), getDocFromServer(doc(site, "bodies", id))]);
      return { metadata: m.exists() ? m.data() : null, text: b.exists() ? String(b.data().text ?? "") : "" };
    },
    async saveContent(id, catalog, text) {
      assertId(id);
      const meta = doc(site, "catalog", id), body = doc(site, "bodies", id);
      const [m, b] = await Promise.all([getDocFromServer(meta), getDocFromServer(body)]);
      const batch = writeBatch(db);
      if (m.exists()) batch.update(meta, { ...catalog, updatedAt: serverTimestamp() });
      else batch.set(meta, { ...catalog, ...times() });
      if (b.exists()) batch.update(body, { text, updatedAt: serverTimestamp() });
      else batch.set(body, { text, ...times() });
      await batch.commit();
    }
  };
}

// src/membership.ts
function message(error) {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "Unable to sign in with those credentials.";
  if (code.includes("email-already-in-use")) return "An account already exists. Sign in or reset your password.";
  if (code.includes("weak-password")) return "Choose a stronger password.";
  if (code.includes("too-many-requests")) return "Too many attempts. Try again later.";
  if (code.includes("permission-denied")) return "You do not have permission to access this content.";
  return "The request could not be completed. Check your connection and try again.";
}
var emulatorApps = /* @__PURE__ */ new Set();
function createPortal({ firebase, siteId, emulator = false }) {
  assertId(siteId);
  if (!firebase.apiKey || !firebase.projectId || !firebase.authDomain || !firebase.appId) throw new Error("Firebase web configuration is incomplete.");
  const name = `membership-${firebase.projectId}-${firebase.appId}`;
  const app = getApps().find((a) => a.name === name) ?? initializeApp(firebase, name);
  const auth = getAuth(app), db = getFirestore(app);
  if (emulator && firebase.projectId !== "demo-membership") throw new Error("Emulator mode requires a demo project.");
  if (emulator && !emulatorApps.has(name)) {
    connectAuthEmulator(auth, "http://127.0.0.1:9199", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8180);
    emulatorApps.add(name);
  }
  if (!emulator && emulatorApps.has(name)) throw new Error("Demo app cannot connect to a live service.");
  const membership = (uid) => doc2(db, "sites", siteId, "members", uid);
  const showMember = (user, member) => {
    if (!member) return { kind: "unregistered", user };
    if (member.status === "pending") return { kind: "pending", user, member };
    if (member.status !== "active" || member.expiresAt && member.expiresAt.toMillis() <= Date.now()) return { kind: "denied", user, member };
    return { kind: "active", user, member };
  };
  function subscribe(next) {
    let stop, seq = 0, timer;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const run = ++seq;
      stop?.();
      clearTimeout(timer);
      next({ kind: "loading" });
      if (!user) {
        next({ kind: "guest" });
        return;
      }
      try {
        await reload(user);
        if (run !== seq) return;
        if (!user.emailVerified) {
          next({ kind: "unverified", user });
          return;
        }
        await user.getIdToken(true);
        if (run !== seq) return;
        stop = onSnapshot(membership(user.uid), { includeMetadataChanges: true }, (snap) => {
          if (run !== seq) return;
          clearTimeout(timer);
          if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {
            next({ kind: "loading" });
            return;
          }
          const m = snap.exists() ? snap.data() : void 0;
          next(showMember(user, m));
          if (m?.expiresAt && m.status === "active") {
            const delay = m.expiresAt.toMillis() - Date.now();
            if (delay > 0 && delay <= 2147483647) timer = setTimeout(() => {
              if (run === seq) next({ kind: "denied", user, member: m });
            }, delay);
          }
        }, (error) => {
          if (run === seq) next({ kind: "error", error: message(error) });
        });
      } catch (error) {
        if (run === seq) next({ kind: "error", error: message(error) });
      }
    });
    return () => {
      seq++;
      stop?.();
      clearTimeout(timer);
      unsubscribe();
    };
  }
  return {
    subscribe,
    auth,
    workspace: workspaceApi(db, auth, siteId),
    async login(email, password) {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    async register(email, password) {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await sendEmailVerification(user);
    },
    async recovery(email) {
      await sendPasswordResetEmail(auth, email.trim());
    },
    async resend() {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser);
    },
    async logout() {
      await signOut(auth);
    },
    async requestMembership() {
      const user = auth.currentUser;
      if (!user) throw new Error("Sign in first.");
      await reload(user);
      if (!user.emailVerified) throw new Error("Verify your email first.");
      await user.getIdToken(true);
      const target = membership(user.uid);
      const existing = await getDocFromServer2(target);
      if (!existing.exists()) await setDoc2(target, { role: "member", status: "pending", tier: 0, expiresAt: null, createdAt: serverTimestamp2(), updatedAt: serverTimestamp2() });
      const api = workspaceApi(db, auth, siteId);
      if (!await api.profile()) await api.saveProfile("");
    },
    async getContent(id) {
      assertId(id);
      const snap = await getDocFromServer2(doc2(db, "sites", siteId, "bodies", id));
      if (!snap.exists()) throw new Error("Content unavailable.");
      return String(snap.data().text ?? "");
    }
  };
}

// src/Workspace.tsx
import { useEffect, useState } from "react";

// src/FormFields.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var fieldStyle = { font: "inherit", padding: 10, border: "1px solid #cbd2dc", borderRadius: 8, color: "#172333", background: "white", boxSizing: "border-box", width: "100%" };
var defaultField = { label: "", type: "text", required: false, options: [] };
var normalizedAnswers = (fields, answers) => fields.map((_, i) => answers[i] ?? null);
var ready = (fields, answers) => fields.every((f, i) => !f.required || (f.type === "checkbox" ? answers[i] === true : typeof answers[i] === "string" && String(answers[i]).trim().length > 0));
function Fields({ fields, answers, onChange }) {
  const set = (i, a) => onChange(fields.map((_, j) => j === i ? a : answers[j] ?? null));
  return /* @__PURE__ */ jsx("div", { style: { display: "grid", gap: 10 }, children: fields.map((f, i) => /* @__PURE__ */ jsxs("label", { style: { display: "grid", gap: 4 }, children: [
    f.label,
    f.required ? " *" : "",
    f.type === "checkbox" ? /* @__PURE__ */ jsx("input", { style: { justifySelf: "start" }, type: "checkbox", checked: answers[i] === true, onChange: (e) => set(i, e.target.checked) }) : f.type === "dropdown" ? /* @__PURE__ */ jsxs("select", { style: fieldStyle, value: typeof answers[i] === "string" ? String(answers[i]) : "", onChange: (e) => set(i, e.target.value || null), children: [
      /* @__PURE__ */ jsx("option", { value: "", children: "Select" }),
      f.options.map((o) => /* @__PURE__ */ jsx("option", { value: o, children: o }, o))
    ] }) : f.type === "longText" ? /* @__PURE__ */ jsx("textarea", { rows: 4, style: fieldStyle, value: typeof answers[i] === "string" ? String(answers[i]) : "", maxLength: 1e4, onChange: (e) => set(i, e.target.value || null) }) : /* @__PURE__ */ jsx("input", { style: fieldStyle, type: f.type === "date" ? "date" : "text", value: typeof answers[i] === "string" ? String(answers[i]) : "", maxLength: 500, onChange: (e) => set(i, e.target.value || null) })
  ] }, i)) });
}
function Response({ submission }) {
  return submission.formFields?.length ? /* @__PURE__ */ jsx("div", { style: { display: "grid", gap: 8 }, children: submission.formFields.map((f, i) => /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsx("strong", { children: f.label }),
    /* @__PURE__ */ jsx("div", { style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" }, children: submission.answers?.[i] === true ? "Yes" : submission.answers?.[i] === false ? "No" : submission.answers?.[i] ?? "Not answered" })
  ] }, i)) }) : /* @__PURE__ */ jsx("p", { style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: 0 }, children: submission.responseText });
}
function FormBuilder({ fields, onChange }) {
  const change = (i, value) => onChange(fields.map((f, j) => j === i ? { ...f, ...value } : f));
  return /* @__PURE__ */ jsxs("div", { style: { display: "grid", gap: 10 }, children: [
    /* @__PURE__ */ jsx("p", { style: { fontSize: 13, margin: 0 }, children: "Add up to five questions. Leave empty for a single long text response." }),
    fields.map((f, i) => /* @__PURE__ */ jsxs("div", { style: { border: "1px solid #dce2ea", padding: 10, borderRadius: 8, display: "grid", gap: 6 }, children: [
      /* @__PURE__ */ jsxs("label", { children: [
        "Question ",
        i + 1,
        /* @__PURE__ */ jsx("input", { style: fieldStyle, maxLength: 120, value: f.label, onChange: (e) => change(i, { label: e.target.value }) })
      ] }),
      /* @__PURE__ */ jsxs("label", { children: [
        "Type",
        /* @__PURE__ */ jsx("select", { style: fieldStyle, value: f.type, onChange: (e) => change(i, { type: e.target.value, options: e.target.value === "dropdown" ? ["Option 1"] : [] }), children: ["text", "longText", "dropdown", "checkbox", "date"].map((t) => /* @__PURE__ */ jsx("option", { value: t, children: t === "longText" ? "Long text" : t }, t)) })
      ] }),
      f.type === "dropdown" && /* @__PURE__ */ jsxs("label", { children: [
        "Options, one per line (max 4)",
        /* @__PURE__ */ jsx("textarea", { rows: 4, style: fieldStyle, value: f.options.join("\n"), onChange: (e) => change(i, { options: e.target.value.split("\n").slice(0, 4).map((s) => s.slice(0, 100)) }) })
      ] }),
      /* @__PURE__ */ jsxs("label", { children: [
        /* @__PURE__ */ jsx("input", { type: "checkbox", checked: f.required, onChange: (e) => change(i, { required: e.target.checked }) }),
        " Required"
      ] }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: () => onChange(fields.filter((_, j) => j !== i)), children: "Remove question" })
    ] }, i)),
    /* @__PURE__ */ jsx("button", { type: "button", disabled: fields.length >= 5, onClick: () => onChange([...fields, { ...defaultField, options: [] }]), children: "Add question" })
  ] });
}
function validFields(fields) {
  return fields.every((f) => f.label.trim() && (f.type !== "dropdown" || f.options.length > 0 && f.options.every((o) => o.trim() && !o.includes("|")) && new Set(f.options).size === f.options.length));
}

// src/Workspace.tsx
import { Fragment, jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var inputStyle = { font: "inherit", padding: 10, border: "1px solid #cbd2dc", borderRadius: 8, color: "#172333", background: "white", boxSizing: "border-box", width: "100%" };
var panelStyle = { padding: 14, border: "1px solid #dce2ea", borderRadius: 9, display: "grid", gap: 8, background: "#fafbfc" };
function Action({ children, onClick, disabled = false }) {
  return /* @__PURE__ */ jsx2("button", { type: "button", disabled, onClick, style: { font: "inherit", fontWeight: 650, padding: "9px 14px", border: 0, borderRadius: 7, color: "white", background: "#1464bf", cursor: "pointer" }, children });
}
function Workspace({ api }) {
  const [data, setData] = useState(null), [name, setName] = useState(""), [formId, setFormId] = useState(""), [answer, setAnswer] = useState(""), [answers, setAnswers] = useState([]), [draft, setDraft] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState(""), [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    setData(null);
    Promise.all([api.loadWorkspace(), api.profile()]).then(([d, p]) => {
      if (live) {
        setData(d);
        setName(p?.displayName ?? "");
      }
    }).catch((e) => {
      if (live) setError(message(e));
    });
    return () => {
      live = false;
    };
  }, [api, refresh]);
  async function run(task, success) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(success);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function edit(s) {
    setFormId(s.formId);
    setAnswer(s.responseText);
    setAnswers(s.answers ?? []);
    setDraft(s);
  }
  function reset() {
    setDraft(null);
    setFormId("");
    setAnswer("");
    setAnswers([]);
  }
  const form = data?.forms.find((f) => f.id === formId);
  const fields = draft ? draft.formFields ?? [] : form?.fields ?? [];
  async function submit(status) {
    await api.submit(formId, fields.length ? "" : answer, status, draft?.id, fields.length ? { formFields: fields, answers: normalizedAnswers(fields, answers) } : void 0);
    reset();
  }
  if (!data) return /* @__PURE__ */ jsx2("p", { role: "status", children: error || "Loading your private workspace\u2026" });
  return /* @__PURE__ */ jsxs2("div", { style: { display: "grid", gap: 14 }, children: [
    /* @__PURE__ */ jsx2("h2", { style: { margin: 0 }, children: "Your workspace" }),
    /* @__PURE__ */ jsxs2("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx2("strong", { children: "Profile" }),
      /* @__PURE__ */ jsxs2("label", { children: [
        "Display name",
        /* @__PURE__ */ jsx2("input", { style: inputStyle, value: name, onChange: (e) => setName(e.target.value), maxLength: 120 })
      ] }),
      /* @__PURE__ */ jsx2(Action, { disabled: busy, onClick: () => void run(() => api.saveProfile(name), "Profile saved."), children: "Save profile" })
    ] }),
    /* @__PURE__ */ jsxs2("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx2("strong", { children: "Assignments" }),
      data.assignments.length === 0 ? /* @__PURE__ */ jsx2("span", { children: "No assignments yet." }) : data.assignments.map((a) => /* @__PURE__ */ jsxs2("div", { style: panelStyle, children: [
        /* @__PURE__ */ jsx2("strong", { children: a.title }),
        /* @__PURE__ */ jsx2("span", { style: { whiteSpace: "pre-wrap" }, children: a.prompt }),
        /* @__PURE__ */ jsxs2("small", { children: [
          a.status,
          a.dueAt ? ` \xB7 Due ${a.dueAt.toDate().toLocaleDateString()}` : ""
        ] })
      ] }, a.id))
    ] }),
    /* @__PURE__ */ jsxs2("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx2("strong", { children: draft ? "Edit saved draft" : "New submission" }),
      /* @__PURE__ */ jsxs2("label", { children: [
        "Form",
        /* @__PURE__ */ jsxs2("select", { "aria-label": "Form", style: inputStyle, value: formId, disabled: !!draft, onChange: (e) => {
          setFormId(e.target.value);
          setAnswers([]);
          setAnswer("");
        }, children: [
          /* @__PURE__ */ jsx2("option", { value: "", children: "Select a form" }),
          data.forms.map((f) => /* @__PURE__ */ jsx2("option", { value: f.id, children: f.title }, f.id))
        ] })
      ] }),
      formId && /* @__PURE__ */ jsxs2(Fragment, { children: [
        /* @__PURE__ */ jsx2("span", { style: { whiteSpace: "pre-wrap" }, children: form?.instructions }),
        fields.length ? /* @__PURE__ */ jsx2(Fields, { fields, answers, onChange: setAnswers }) : /* @__PURE__ */ jsx2("textarea", { style: inputStyle, "aria-label": "Your response", rows: 5, value: answer, onChange: (e) => setAnswer(e.target.value), maxLength: 2e4 }),
        /* @__PURE__ */ jsxs2("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [
          /* @__PURE__ */ jsx2(Action, { disabled: busy || !form, onClick: () => void run(() => submit("draft"), "Draft saved."), children: "Save draft" }),
          /* @__PURE__ */ jsx2(Action, { disabled: busy || !form || !(fields.length ? ready(fields, answers) : answer.trim()), onClick: () => void run(() => submit("submitted"), "Submitted for review."), children: "Submit" }),
          draft && /* @__PURE__ */ jsx2("button", { type: "button", onClick: reset, children: "Cancel editing" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs2("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx2("strong", { children: "My submissions" }),
      data.submissions.length === 0 ? /* @__PURE__ */ jsx2("span", { children: "No submissions yet." }) : data.submissions.map((s) => /* @__PURE__ */ jsxs2("div", { style: panelStyle, children: [
        /* @__PURE__ */ jsxs2("strong", { children: [
          data.forms.find((f) => f.id === s.formId)?.title ?? s.formId,
          " \xB7 ",
          s.status
        ] }),
        /* @__PURE__ */ jsx2(Response, { submission: s }),
        s.status === "draft" && /* @__PURE__ */ jsx2(Action, { onClick: () => edit(s), children: "Edit draft" }),
        data.feedback.filter((f) => f.submissionId === s.id).map((f) => /* @__PURE__ */ jsxs2("div", { children: [
          /* @__PURE__ */ jsx2("strong", { children: "Private feedback" }),
          /* @__PURE__ */ jsx2("p", { style: { whiteSpace: "pre-wrap" }, children: f.message })
        ] }, f.id))
      ] }, s.id))
    ] }),
    error && /* @__PURE__ */ jsx2("p", { role: "alert", children: error }),
    notice && /* @__PURE__ */ jsx2("p", { role: "status", children: notice })
  ] });
}

// src/Admin.tsx
import { useEffect as useEffect2, useState as useState2 } from "react";
import { Timestamp as Timestamp2 } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { Fragment as Fragment2, jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var blankCatalog = { title: "", teaser: "", slug: "", coverUrl: "", published: false, publicAccess: false, requiredTier: 1 };
var blankForm = { title: "", instructions: "", published: false, fields: [] };
function Admin({ api }) {
  const [data, setData] = useState2(null), [work, setWork] = useState2(null), [uid, setUid] = useState2(""), [tier, setTier] = useState2(0), [status, setStatus] = useState2("pending"), [expiry, setExpiry] = useState2(""), [contentId, setContentId] = useState2(""), [catalog, setCatalog] = useState2(blankCatalog), [body, setBody] = useState2(""), [publicConfirmed, setPublicConfirmed] = useState2(false), [formId, setFormId] = useState2(""), [form, setForm] = useState2(blankForm), [assignmentTitle, setAssignmentTitle] = useState2(""), [assignmentPrompt, setAssignmentPrompt] = useState2(""), [due, setDue] = useState2(""), [submissionId, setSubmissionId] = useState2(""), [feedback, setFeedback] = useState2(""), [refresh, setRefresh] = useState2(0), [busy, setBusy] = useState2(false), [notice, setNotice] = useState2(""), [error, setError] = useState2("");
  useEffect2(() => {
    let live = true;
    setData(null);
    Promise.all([api.listMembers(), api.listCatalog(), api.listForms()]).then(([members, catalog2, forms]) => {
      if (live) setData({ members, catalog: catalog2, forms });
    }).catch((e) => {
      if (live) setError(message(e));
    });
    return () => {
      live = false;
    };
  }, [api, refresh]);
  useEffect2(() => {
    let live = true;
    setWork(null);
    if (uid) api.listMemberWork(uid).then((v) => {
      if (live) setWork(v);
    }).catch((e) => {
      if (live) setError(message(e));
    });
    return () => {
      live = false;
    };
  }, [api, uid, refresh]);
  async function run(task, success) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(success);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function selectMember(id) {
    setUid(id);
    setWork(null);
    setSubmissionId("");
    setFeedback("");
    setAssignmentTitle("");
    setAssignmentPrompt("");
    const m = data?.members.find((m2) => m2.id === id);
    if (m) {
      setTier(m.tier);
      setStatus(m.status);
      setExpiry(m.expiresAt ? m.expiresAt.toDate().toISOString().slice(0, 10) : "");
    }
  }
  if (!data) return /* @__PURE__ */ jsx3("p", { role: "status", children: error || "Loading administration\u2026" });
  const selected = data.members.find((m) => m.id === uid);
  return /* @__PURE__ */ jsxs3("div", { style: { display: "grid", gap: 14 }, children: [
    /* @__PURE__ */ jsx3("h2", { style: { margin: 0 }, children: "Site administration" }),
    /* @__PURE__ */ jsxs3("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx3("strong", { children: "Members" }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Member",
        /* @__PURE__ */ jsxs3("select", { "aria-label": "Member", style: inputStyle, value: uid, onChange: (e) => selectMember(e.target.value), children: [
          /* @__PURE__ */ jsx3("option", { value: "", children: "Select member" }),
          data.members.map((m) => /* @__PURE__ */ jsxs3("option", { value: m.id, children: [
            m.profile?.email ?? m.id,
            " \xB7 ",
            m.status
          ] }, m.id))
        ] })
      ] }),
      selected && /* @__PURE__ */ jsxs3(Fragment2, { children: [
        /* @__PURE__ */ jsxs3("p", { style: { margin: 0 }, children: [
          selected.profile?.displayName || "No display name",
          " \xB7 ",
          selected.role
        ] }),
        selected.role === "member" && /* @__PURE__ */ jsxs3(Fragment2, { children: [
          /* @__PURE__ */ jsxs3("label", { children: [
            "Status",
            /* @__PURE__ */ jsx3("select", { style: inputStyle, value: status, onChange: (e) => setStatus(e.target.value), children: ["pending", "active", "suspended", "revoked"].map((s) => /* @__PURE__ */ jsx3("option", { children: s }, s)) })
          ] }),
          /* @__PURE__ */ jsxs3("label", { children: [
            "Tier",
            /* @__PURE__ */ jsx3("select", { style: inputStyle, value: tier, onChange: (e) => setTier(Number(e.target.value)), children: [0, 1, 2, 3].map((t) => /* @__PURE__ */ jsx3("option", { value: t, children: t === 0 ? "Free" : `Pro ${t}` }, t)) })
          ] }),
          /* @__PURE__ */ jsxs3("label", { children: [
            "Expiry (optional, UTC)",
            /* @__PURE__ */ jsx3("input", { type: "date", style: inputStyle, value: expiry, onChange: (e) => setExpiry(e.target.value) })
          ] }),
          /* @__PURE__ */ jsx3(Action, { disabled: busy, onClick: () => void run(() => api.setMembership(uid, status, tier, expiry ? Timestamp2.fromDate(/* @__PURE__ */ new Date(`${expiry}T23:59:59.999Z`)) : null), "Membership updated."), children: "Save membership" })
        ] })
      ] })
    ] }),
    uid && work && /* @__PURE__ */ jsxs3("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx3("strong", { children: "Private work" }),
      work.submissions.map((s) => /* @__PURE__ */ jsxs3("div", { style: panelStyle, children: [
        /* @__PURE__ */ jsxs3("strong", { children: [
          s.formId,
          " \xB7 ",
          s.status
        ] }),
        /* @__PURE__ */ jsx3(Response, { submission: s }),
        s.status === "submitted" && /* @__PURE__ */ jsx3(Action, { disabled: busy, onClick: () => void run(() => api.review(uid, s.id), "Marked reviewed."), children: "Mark reviewed" }),
        work.feedback.filter((f) => f.submissionId === s.id).map((f) => /* @__PURE__ */ jsx3("p", { style: { whiteSpace: "pre-wrap" }, children: f.message }, f.id))
      ] }, s.id)),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Feedback for submission",
        /* @__PURE__ */ jsxs3("select", { style: inputStyle, value: submissionId, onChange: (e) => setSubmissionId(e.target.value), children: [
          /* @__PURE__ */ jsx3("option", { value: "", children: "Select submission" }),
          work.submissions.map((s) => /* @__PURE__ */ jsxs3("option", { value: s.id, children: [
            s.formId,
            " \xB7 ",
            s.status
          ] }, s.id))
        ] })
      ] }),
      /* @__PURE__ */ jsx3("textarea", { "aria-label": "Private feedback", style: inputStyle, value: feedback, onChange: (e) => setFeedback(e.target.value), maxLength: 2e4 }),
      /* @__PURE__ */ jsx3(Action, { disabled: busy || !submissionId || !feedback.trim(), onClick: () => void run(async () => {
        await api.addFeedback(uid, submissionId, feedback);
        setFeedback("");
      }, "Feedback sent privately."), children: "Save feedback" }),
      /* @__PURE__ */ jsx3("strong", { children: "Assignments" }),
      work.assignments.map((a) => /* @__PURE__ */ jsxs3("div", { style: panelStyle, children: [
        a.title,
        " \xB7 ",
        a.status,
        a.status === "open" && /* @__PURE__ */ jsx3(Action, { disabled: busy, onClick: () => void run(() => api.updateAssignment(uid, a.id, "completed"), "Assignment completed."), children: "Complete" })
      ] }, a.id)),
      /* @__PURE__ */ jsx3("input", { placeholder: "Assignment title", "aria-label": "Assignment title", style: inputStyle, value: assignmentTitle, onChange: (e) => setAssignmentTitle(e.target.value), maxLength: 200 }),
      /* @__PURE__ */ jsx3("textarea", { placeholder: "Instructions", "aria-label": "Assignment instructions", style: inputStyle, value: assignmentPrompt, onChange: (e) => setAssignmentPrompt(e.target.value), maxLength: 1e4 }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Due date",
        /* @__PURE__ */ jsx3("input", { type: "date", style: inputStyle, value: due, onChange: (e) => setDue(e.target.value) })
      ] }),
      /* @__PURE__ */ jsx3(Action, { disabled: busy || !assignmentTitle.trim() || !assignmentPrompt.trim(), onClick: () => void run(async () => {
        await api.assign(uid, assignmentTitle, assignmentPrompt, due ? /* @__PURE__ */ new Date(`${due}T23:59:59.999Z`) : null);
        setAssignmentTitle("");
        setAssignmentPrompt("");
        setDue("");
      }, "Assignment saved."), children: "Assign task" })
    ] }),
    /* @__PURE__ */ jsxs3("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx3("strong", { children: "Content publishing" }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Saved article",
        /* @__PURE__ */ jsxs3("select", { style: inputStyle, value: data.catalog.some((x) => x.id === contentId) ? contentId : "", onChange: (e) => {
          const id = e.target.value;
          setContentId(id);
          setPublicConfirmed(false);
          if (id) void run(async () => {
            const value = await api.editContent(id);
            setCatalog(value.metadata ?? blankCatalog);
            setBody(value.text);
          }, "Content loaded.");
          else {
            setCatalog(blankCatalog);
            setBody("");
          }
        }, children: [
          /* @__PURE__ */ jsx3("option", { value: "", children: "New article" }),
          data.catalog.map((c) => /* @__PURE__ */ jsxs3("option", { value: c.id, children: [
            c.title,
            " ",
            c.published ? "" : "(draft)"
          ] }, c.id))
        ] })
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Content ID",
        /* @__PURE__ */ jsx3("input", { style: inputStyle, value: contentId, disabled: data.catalog.some((x) => x.id === contentId), onChange: (e) => setContentId(e.target.value) })
      ] }),
      ["title", "teaser", "slug", "coverUrl"].map((k) => /* @__PURE__ */ jsxs3("label", { children: [
        k,
        /* @__PURE__ */ jsx3("input", { style: inputStyle, value: catalog[k], onChange: (e) => setCatalog((v) => ({ ...v, [k]: e.target.value })) })
      ] }, k)),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Article body",
        /* @__PURE__ */ jsx3("textarea", { style: inputStyle, rows: 8, maxLength: 1e5, value: body, onChange: (e) => setBody(e.target.value) })
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Required tier",
        /* @__PURE__ */ jsx3("select", { style: inputStyle, value: catalog.requiredTier, onChange: (e) => setCatalog((v) => ({ ...v, requiredTier: Number(e.target.value) })), children: [0, 1, 2, 3].map((t) => /* @__PURE__ */ jsx3("option", { value: t, children: t === 0 ? "Free" : `Pro ${t}` }, t)) })
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: catalog.published, onChange: (e) => setCatalog((v) => ({ ...v, published: e.target.checked })) }),
        " Publish catalog entry"
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: catalog.publicAccess, onChange: (e) => {
          setPublicConfirmed(false);
          setCatalog((v) => ({ ...v, publicAccess: e.target.checked }));
        } }),
        " Allow public body access"
      ] }),
      catalog.publicAccess && catalog.published && /* @__PURE__ */ jsxs3("label", { children: [
        /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: publicConfirmed, onChange: (e) => setPublicConfirmed(e.target.checked) }),
        " I confirm the entire body can safely be public. Previously public copies cannot be recalled."
      ] }),
      /* @__PURE__ */ jsx3("p", { style: { margin: 0, fontSize: 13 }, children: "Published title, teaser, slug and cover URL are public. Keep private material in the body only." }),
      /* @__PURE__ */ jsx3(Action, { disabled: busy || !contentId || !catalog.title.trim() || catalog.publicAccess && catalog.published && !publicConfirmed, onClick: () => void run(() => api.saveContent(contentId, catalog, body), "Article saved."), children: "Save article" })
    ] }),
    /* @__PURE__ */ jsxs3("section", { style: panelStyle, children: [
      /* @__PURE__ */ jsx3("strong", { children: "Submission forms" }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Saved form",
        /* @__PURE__ */ jsxs3("select", { style: inputStyle, value: data.forms.some((f) => f.id === formId) ? formId : "", onChange: (e) => {
          const f = data.forms.find((f2) => f2.id === e.target.value);
          setFormId(e.target.value);
          setForm(f ? { title: f.title, instructions: f.instructions, published: f.published, fields: f.fields ?? [] } : blankForm);
        }, children: [
          /* @__PURE__ */ jsx3("option", { value: "", children: "New form" }),
          data.forms.map((f) => /* @__PURE__ */ jsx3("option", { value: f.id, children: f.title }, f.id))
        ] })
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Form ID",
        /* @__PURE__ */ jsx3("input", { style: inputStyle, value: formId, disabled: data.forms.some((f) => f.id === formId), onChange: (e) => setFormId(e.target.value) })
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Title",
        /* @__PURE__ */ jsx3("input", { style: inputStyle, value: form.title, onChange: (e) => setForm((v) => ({ ...v, title: e.target.value })) })
      ] }),
      /* @__PURE__ */ jsxs3("label", { children: [
        "Instructions",
        /* @__PURE__ */ jsx3("textarea", { style: inputStyle, value: form.instructions, onChange: (e) => setForm((v) => ({ ...v, instructions: e.target.value })) })
      ] }),
      /* @__PURE__ */ jsx3(FormBuilder, { fields: form.fields ?? [], onChange: (fields) => setForm((v) => ({ ...v, fields })) }),
      /* @__PURE__ */ jsxs3("label", { children: [
        /* @__PURE__ */ jsx3("input", { type: "checkbox", checked: form.published, onChange: (e) => setForm((v) => ({ ...v, published: e.target.checked })) }),
        " Available to members"
      ] }),
      /* @__PURE__ */ jsx3(Action, { disabled: busy || !formId || !form.title.trim() || !validFields(form.fields ?? []), onClick: () => void run(() => api.saveForm(formId, form), "Form saved."), children: "Save form" })
    ] }),
    notice && /* @__PURE__ */ jsx3("p", { role: "status", children: notice }),
    error && /* @__PURE__ */ jsx3("p", { role: "alert", children: error })
  ] });
}

// src/Portal.tsx
import { Fragment as Fragment3, jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
var field = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #d3d7df", borderRadius: 8, font: "inherit", background: "#fff", color: "#16202a" };
function Portal({ firebase, siteId, emulator = false, view = "account", contentId = "", accent = "#1464bf", style }) {
  const configKey = JSON.stringify(firebase);
  const result = useMemo(() => {
    try {
      return { client: createPortal({ firebase, siteId, emulator }), error: "" };
    } catch (e) {
      return { client: null, error: e instanceof Error ? e.message : "Invalid configuration." };
    }
  }, [configKey, siteId, emulator]);
  const client = result.client;
  const [state, setState] = useState3({ kind: "loading" }), [mode, setMode] = useState3("login");
  const [email, setEmail] = useState3(""), [password, setPassword] = useState3(""), [notice, setNotice] = useState3(""), [busy, setBusy] = useState3(false), [content, setContent] = useState3(null), [contentError, setContentError] = useState3(""), [epoch, setEpoch] = useState3(0);
  useEffect3(() => {
    setState({ kind: "loading" });
    return client?.subscribe(setState);
  }, [client, epoch]);
  useEffect3(() => {
    let current = true;
    setContent(null);
    setContentError("");
    if (view === "content" && client && contentId && state.kind === "active") client.getContent(contentId).then((t) => {
      if (current) setContent(t);
    }).catch((e) => {
      if (current) setContentError(message(e));
    });
    return () => {
      current = false;
    };
  }, [client, view, contentId, state]);
  const btn = { font: "inherit", fontWeight: 650, cursor: "pointer", padding: "11px 14px", borderRadius: 8, border: 0, background: accent, color: "white", textAlign: "center" };
  async function action(task) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await task();
    } catch (e) {
      setNotice(message(e));
    } finally {
      setBusy(false);
    }
  }
  const button = (label, task) => /* @__PURE__ */ jsx4("button", { type: "button", style: btn, disabled: busy, onClick: () => void action(task), children: label });
  const link = (label, task) => /* @__PURE__ */ jsx4("button", { type: "button", style: { ...btn, background: "none", color: accent, padding: 6 }, onClick: task, children: label });
  const card = { width: "100%", height: "auto", minHeight: 100, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 12, border: "1px solid #e0e4ea", borderRadius: 12, padding: 22, background: "#fff", color: "#16202a", font: "16px/1.5 system-ui,sans-serif", ...style };
  const heading = (text) => /* @__PURE__ */ jsx4("h2", { style: { fontSize: 22, margin: 0, lineHeight: 1.2 }, children: text });
  if (!client) return /* @__PURE__ */ jsxs4("section", { style: card, children: [
    heading("Membership setup"),
    /* @__PURE__ */ jsx4("p", { role: "status", children: result.error })
  ] });
  return /* @__PURE__ */ jsxs4("section", { style: card, "aria-label": "Membership portal", children: [
    state.kind === "loading" && /* @__PURE__ */ jsx4("p", { role: "status", children: "Checking access\u2026" }),
    state.kind === "error" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      heading("Unable to verify access"),
      /* @__PURE__ */ jsx4("p", { role: "alert", children: state.error }),
      link("Retry", () => setEpoch((n) => n + 1))
    ] }),
    state.kind === "guest" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      /* @__PURE__ */ jsxs4("div", { children: [
        heading(mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Reset password"),
        /* @__PURE__ */ jsx4("p", { style: { margin: "5px 0 0", color: "#526173" }, children: mode === "register" ? "Use your email address to request access." : mode === "reset" ? "Enter your email to request a reset link." : "Access your personal membership." })
      ] }),
      /* @__PURE__ */ jsxs4("form", { style: { display: "grid", gap: 10 }, onSubmit: (e) => {
        e.preventDefault();
        void action(async () => {
          if (mode === "login") {
            await client.login(email, password);
            setPassword("");
          } else if (mode === "register") {
            await client.register(email, password);
            setPassword("");
          } else {
            await client.recovery(email);
            setNotice("If an account exists, check your email for reset instructions.");
          }
        });
      }, children: [
        /* @__PURE__ */ jsxs4("label", { children: [
          "Email",
          /* @__PURE__ */ jsx4("input", { autoComplete: "email", type: "email", value: email, onChange: (e) => setEmail(e.target.value), required: true, style: field })
        ] }),
        mode !== "reset" && /* @__PURE__ */ jsxs4("label", { children: [
          "Password",
          /* @__PURE__ */ jsx4("input", { type: "password", autoComplete: mode === "register" ? "new-password" : "current-password", value: password, onChange: (e) => setPassword(e.target.value), required: true, minLength: mode === "register" ? 8 : void 0, style: field })
        ] }),
        /* @__PURE__ */ jsx4("button", { type: "submit", disabled: busy, style: btn, children: busy ? "Please wait\u2026" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link" })
      ] }),
      /* @__PURE__ */ jsx4("div", { style: { display: "flex", flexWrap: "wrap", justifyContent: "space-between" }, children: mode === "login" ? /* @__PURE__ */ jsxs4(Fragment3, { children: [
        link("Create an account", () => {
          setNotice("");
          setMode("register");
        }),
        link("Forgot password?", () => {
          setNotice("");
          setMode("reset");
        })
      ] }) : link("Back to sign in", () => {
        setNotice("");
        setMode("login");
      }) })
    ] }),
    state.kind === "unverified" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      heading("Verify your email"),
      /* @__PURE__ */ jsx4("p", { children: "Check your inbox, then return here to continue." }),
      link("I have verified my email", () => setEpoch((n) => n + 1)),
      button("Resend verification email", async () => {
        await client.resend();
        setNotice("Verification email sent.");
      })
    ] }),
    state.kind === "unregistered" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      heading("Request membership"),
      /* @__PURE__ */ jsx4("p", { children: "Your email is verified. Request access to this site." }),
      button("Request access", client.requestMembership)
    ] }),
    state.kind === "pending" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      heading("Approval pending"),
      /* @__PURE__ */ jsx4("p", { children: "Your request is awaiting approval." }),
      link("Refresh membership request", () => void action(client.requestMembership))
    ] }),
    state.kind === "denied" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      heading("Access unavailable"),
      /* @__PURE__ */ jsx4("p", { children: "Your membership is not active. Contact the site administrator." })
    ] }),
    state.kind === "active" && view === "account" && /* @__PURE__ */ jsxs4(Fragment3, { children: [
      heading("Your membership"),
      /* @__PURE__ */ jsx4("p", { style: { margin: 0, overflowWrap: "anywhere" }, children: state.user?.email }),
      /* @__PURE__ */ jsxs4("div", { style: { background: "#eef4f9", borderRadius: 8, padding: 12 }, children: [
        "Membership: ",
        state.member?.tier === 0 ? "Free" : `Pro ${state.member?.tier}`,
        " \xB7 ",
        state.member?.role === "admin" ? "Administrator" : "Member"
      ] })
    ] }),
    state.kind === "active" && view === "content" && (contentError ? /* @__PURE__ */ jsx4("p", { role: "alert", children: contentError }) : content === null ? /* @__PURE__ */ jsx4("p", { role: "status", children: "Loading protected content\u2026" }) : /* @__PURE__ */ jsx4("div", { style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" }, children: content })),
    state.kind === "active" && view === "workspace" && /* @__PURE__ */ jsx4(Workspace, { api: client.workspace }, state.user?.uid),
    state.kind === "active" && view === "admin" && (state.member?.role === "admin" ? /* @__PURE__ */ jsx4(Admin, { api: client.workspace }, state.user?.uid) : /* @__PURE__ */ jsx4("p", { role: "alert", children: "Administrator access required." })),
    ["unverified", "unregistered", "pending", "denied", "active", "error"].includes(state.kind) && state.user && link("Sign out", () => void action(client.logout)),
    notice && /* @__PURE__ */ jsx4("p", { role: "status", style: { margin: 0 }, children: notice })
  ] });
}

// framer/Membership.tsx
import { jsx as jsx5, jsxs as jsxs5 } from "react/jsx-runtime";
function Membership(p) {
  if (RenderTarget.current() === RenderTarget.canvas) return /* @__PURE__ */ jsxs5("div", { style: { ...p.style, display: "grid", placeItems: "center", minHeight: 120, background: "#edf2f7", color: "#172b44", border: "1px dashed #92a7be", borderRadius: 10, padding: 16, font: "14px system-ui" }, children: [
    "Membership \xB7 ",
    p.view,
    " \u2014 preview to test"
  ] });
  return /* @__PURE__ */ jsx5(Portal, { firebase: { apiKey: p.apiKey, authDomain: p.authDomain, projectId: p.projectId, appId: p.appId }, siteId: p.siteId, view: p.view, contentId: p.contentId, accent: p.accent, style: p.style }, `${p.projectId}:${p.siteId}:${p.view}:${p.contentId}`);
}
Membership.defaultProps = { apiKey: "", authDomain: "", projectId: "", appId: "", siteId: "bsh-personal", view: "account", contentId: "", accent: "#1464bf" };
addPropertyControls(Membership, { apiKey: { type: ControlType.String, title: "Web API key" }, authDomain: { type: ControlType.String, title: "Auth domain" }, projectId: { type: ControlType.String, title: "Project ID" }, appId: { type: ControlType.String, title: "Web app ID" }, siteId: { type: ControlType.String, title: "Site ID" }, view: { type: ControlType.Enum, title: "View", options: ["account", "content", "workspace", "admin"], optionTitles: ["Account", "Secure content", "Workspace", "Administration"] }, contentId: { type: ControlType.String, title: "Content ID", hidden: (p) => p.view !== "content" }, accent: { type: ControlType.Color, title: "Accent" } });
export {
  Membership as default
};
