const API_BASE = (window.BLOG_API_BASE || "https://mall.liliangv.com").replace(/\/$/, "");
const PAGE_SIZE = 5;
const TOKEN_KEY = "blog_admin_token";
const COMMENT_TOKEN_KEY = "blog_user_token";
const COMMENT_NAME_KEY = "blog_user_name";
const ACCOUNT_USER_KEY = "blog_user_profile";
const FALLBACK_AVATAR = "./assets/li-liang-avatar.jpg";
const categoryLabels = {
  product: "产品思考",
  development: "开发记录",
  ai: "开发记录",
  life: "创造日常",
};

const sampleArticles = [
  {
    id: "sample-1",
    category: "product",
    title: "从一个想法到上线：让个人项目真正开始",
    summary: "不必先等一个完美的计划。把最小的可用版本做出来，反馈才会出现。",
    content: "很多个人项目停在“再想清楚一点”。但一个想法只有遇到真实的使用场景，才会显露出值得继续的部分。先写下它为谁解决什么问题，再做一条最短的使用路径。\n\n发布不是终点，而是第一次获得反馈的开始。小步上线、认真观察、持续调整，比一开始追求面面俱到更容易把项目带到真实世界。",
    published_at: "2026-11-26",
  },
  {
    id: "sample-2",
    category: "development",
    title: "Agent 时代，好的工作流从哪里开始？",
    summary: "工具可以替我们加速，但先想清楚要解决什么，依然是人的工作。",
    content: "试着从一个真实、重复又足够具体的小任务开始，而不是先追逐工具本身。把输入、判断和期望结果说清楚，再观察 Agent 能稳定完成哪一段。\n\n好的自动化不只是减少点击，也让人更容易检查结果、修正方向，并保留对最终决定的掌控。",
    published_at: "2026-11-18",
  },
  {
    id: "sample-3",
    category: "life",
    title: "持续创造：让小小的进展留下痕迹",
    summary: "记录过程不是为了证明忙碌，而是为了看见自己正在慢慢前进。",
    content: "长期创造不一定每天都有惊人的产出。记下一次尝试、一段判断或一个还没解决的问题，就已经为下一次开始留下了线索。\n\n当这些片段积累起来，回头看时就不再只有零散的结果，还能看见方法怎样改变、问题怎样被解决，以及下一步可以去哪里。",
    published_at: "2026-11-08",
  },
];

const articleList = document.querySelector("#article-list");
const searchInput = document.querySelector("#article-search");
const emptyState = document.querySelector("#empty-state");
const articleStatus = document.querySelector("#article-status");
const articleCount = document.querySelector("#article-count");
const pagination = document.querySelector("#pagination");
const adminDialog = document.querySelector("#admin-dialog");
const adminTrigger = document.querySelector("#open-admin");
const adminLogin = document.querySelector("#admin-login");
const adminEditor = document.querySelector("#admin-editor");
const adminError = document.querySelector("#admin-error");
const articleForm = document.querySelector("#article-form");
const editorStatus = document.querySelector("#editor-status");
const mediaFile = document.querySelector("#media-file");
const commentAuthDialog = document.querySelector("#comment-auth-dialog");
const commentLoginForm = document.querySelector("#comment-login-form");
const commentRegisterForm = document.querySelector("#comment-register-form");
const commentAuthError = document.querySelector("#comment-auth-error");
const commentAuthContext = document.querySelector("#comment-auth-context");
const accountProfile = document.querySelector("#account-profile");
const accountLoginLink = document.querySelector("#open-user-auth");
const accountRegisterLink = document.querySelector(".account-register");
const profileTrigger = document.querySelector("#profile-trigger");
const profileAvatar = document.querySelector("#profile-avatar");
const profileAvatarLarge = document.querySelector("#profile-avatar-large");
const profileNickname = document.querySelector("#profile-nickname");
const profileUsername = document.querySelector("#profile-username");
const profilePoints = document.querySelector("#profile-points");
const profileMonthLabel = document.querySelector("#profile-month-label");
const profileCalendarDays = document.querySelector("#profile-calendar-days");
const profileCheckinStatus = document.querySelector("#profile-checkin-status");
const profileCheckinButton = document.querySelector("#profile-checkin-button");
const profileMonthPrev = document.querySelector("#profile-month-prev");
const profileMonthNext = document.querySelector("#profile-month-next");
const profileEditTrigger = document.querySelector("#profile-edit-trigger");
const profileLogout = document.querySelector("#profile-logout");
const profileNameForm = document.querySelector("#profile-name-form");
const profileNicknameInput = document.querySelector("#profile-nickname-input");
const profileNameCancel = document.querySelector("#profile-name-cancel");
const profileNameStatus = document.querySelector("#profile-name-status");

let articles = [...sampleArticles];
let currentPage = 1;
let adminPosts = [];
let pendingUploadType = "image";
let editingPostId = "";
let pendingCommentTarget = null;
let currentAccountUser = null;
let viewedCalendarMonth = browserMonth();
let checkinSummary = null;
let checkinRequestId = 0;

function request(path, { method = "GET", body, token = "" } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["X-Token"] = token;

  return fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async (response) => {
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("服务器响应格式无效");
    }
    if (!response.ok || result.code !== 0) {
      const error = new Error(result.message || `请求失败 (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return result.data;
  });
}

function browserMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  return `${year}-${month}`;
}

function browserDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const datePart = (type) => parts.find((part) => part.type === type).value;
  return `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
}

function setCheckinStatus(message, isError = false) {
  profileCheckinStatus.textContent = message;
  profileCheckinStatus.classList.toggle("is-error", isError);
}

function profileAvatarUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return FALLBACK_AVATAR;
  try {
    const url = new URL(raw, API_BASE);
    if (!["http:", "https:"].includes(url.protocol) || url.origin !== new URL(API_BASE).origin) {
      return FALLBACK_AVATAR;
    }
    return url.href;
  } catch {
    return FALLBACK_AVATAR;
  }
}

function setProfileImage(image, value) {
  image.onerror = () => {
    image.onerror = null;
    image.src = FALLBACK_AVATAR;
  };
  image.src = profileAvatarUrl(value);
}

function setAccountUser(user) {
  currentAccountUser = user?.username ? {
    username: String(user.username),
    nickname: String(user.nickname || user.username),
    avatar: String(user.avatar || ""),
    role: String(user.role || "buyer"),
  } : null;
  const loggedIn = Boolean(currentAccountUser);
  accountProfile.hidden = !loggedIn;
  accountLoginLink.hidden = loggedIn;
  accountRegisterLink.hidden = loggedIn;
  profileTrigger.setAttribute("aria-expanded", "false");
  accountProfile.classList.remove("is-open");
  profileNameForm.hidden = true;
  profileEditTrigger.setAttribute("aria-expanded", "false");
  profileNameStatus.textContent = "";
  profileNameStatus.hidden = true;
  profileNameStatus.classList.remove("is-error");
  viewedCalendarMonth = browserMonth();
  checkinSummary = null;
  checkinRequestId += 1;
  profilePoints.textContent = "0";
  profileCalendarDays.replaceChildren();

  if (!currentAccountUser) return;
  profileNickname.textContent = currentAccountUser.nickname;
  profileUsername.textContent = `@${currentAccountUser.username}`;
  setProfileImage(profileAvatar, currentAccountUser.avatar);
  setProfileImage(profileAvatarLarge, currentAccountUser.avatar);
  setCheckinStatus("按北京时间每日签到一次，可领取 10 积分。");
  profileCheckinButton.disabled = true;
  profileCheckinButton.textContent = "正在读取签到状态…";
  renderCheckinCalendar();
}

function persistAccountUser(user) {
  const cachedUser = {
    username: String(user.username || ""),
    nickname: String(user.nickname || user.username || ""),
    avatar: String(user.avatar || ""),
    role: String(user.role || "buyer"),
  };
  sessionStorage.setItem(ACCOUNT_USER_KEY, JSON.stringify(cachedUser));
  setAccountUser(cachedUser);
}

function clearAccountSession() {
  sessionStorage.removeItem(COMMENT_TOKEN_KEY);
  sessionStorage.removeItem(COMMENT_NAME_KEY);
  sessionStorage.removeItem(ACCOUNT_USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem("blog_admin_name");
  setAccountUser(null);
  adminTrigger.hidden = true;
  adminPosts = [];
  document.querySelectorAll(".article-comments").forEach(updateCommentFormState);
}

function renderCheckinCalendar(summary = null) {
  const [year, monthNumber] = viewedCalendarMonth.split("-").map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1).getDay();
  const dayCount = new Date(year, monthNumber, 0).getDate();
  const checkedDates = new Set(summary?.month === viewedCalendarMonth ? summary.checkinDates : []);
  const today = summary?.today || browserDate();

  profileMonthLabel.textContent = `${year}年${monthNumber}月`;
  profileCalendarDays.setAttribute("aria-label", `${year}年${monthNumber}月签到日历`);
  profileCalendarDays.replaceChildren();
  for (let index = 0; index < firstDay; index += 1) {
    const empty = document.createElement("span");
    empty.className = "profile-calendar-day is-empty";
    empty.setAttribute("aria-hidden", "true");
    profileCalendarDays.append(empty);
  }
  for (let day = 1; day <= dayCount; day += 1) {
    const date = `${viewedCalendarMonth}-${String(day).padStart(2, "0")}`;
    const checkedIn = checkedDates.has(date);
    const cell = createTextElement("span", "profile-calendar-day", String(day));
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", `${date}${date === today ? "，今天" : ""}${checkedIn ? "，已签到" : ""}`);
    if (date === today) cell.classList.add("is-today");
    if (checkedIn) cell.classList.add("is-checked");
    profileCalendarDays.append(cell);
  }

  profileMonthPrev.disabled = viewedCalendarMonth <= "2000-01";
  profileMonthNext.disabled = viewedCalendarMonth >= browserMonth();
  if (summary?.month === viewedCalendarMonth) {
    profilePoints.textContent = String(summary.totalPoints);
    profileCheckinButton.disabled = summary.checkedInToday;
    profileCheckinButton.textContent = summary.checkedInToday
      ? "今日已签到"
      : `签到领取 ${summary.dailyPoints} 积分`;
  } else {
    profileCheckinButton.disabled = true;
    profileCheckinButton.textContent = "正在读取签到状态…";
  }
}

async function loadCheckinCalendar(force = false) {
  const token = getCommentToken();
  if (!token || !currentAccountUser) return;
  if (!force && checkinSummary?.month === viewedCalendarMonth) return;

  const month = viewedCalendarMonth;
  const requestId = ++checkinRequestId;
  profileCheckinButton.disabled = true;
  profileCheckinButton.textContent = "正在读取签到状态…";
  setCheckinStatus("正在载入签到记录…");
  try {
    const summary = await request(`/api/me/checkins?month=${encodeURIComponent(month)}`, { token });
    if (requestId !== checkinRequestId || !currentAccountUser) return;
    profilePoints.textContent = String(summary.totalPoints);
    if (month !== viewedCalendarMonth) return;
    checkinSummary = summary;
    renderCheckinCalendar(summary);
    setCheckinStatus(summary.checkedInToday
      ? "今天已完成签到，明天再来领取积分。"
      : `今天签到可领取 ${summary.dailyPoints} 积分。`);
  } catch (error) {
    if (requestId !== checkinRequestId) return;
    if (error.status === 401) {
      clearAccountSession();
      return;
    }
    profileCheckinButton.disabled = true;
    profileCheckinButton.textContent = "暂无法签到";
    setCheckinStatus(`签到记录加载失败：${error.message}`, true);
  }
}

function changeCalendarMonth(offset) {
  const [year, monthNumber] = viewedCalendarMonth.split("-").map(Number);
  const next = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  viewedCalendarMonth = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  checkinSummary = null;
  renderCheckinCalendar();
  loadCheckinCalendar();
}

async function submitDailyCheckin() {
  const token = getCommentToken();
  if (!token || !currentAccountUser || profileCheckinButton.disabled) return;
  profileCheckinButton.disabled = true;
  profileCheckinButton.textContent = "正在签到…";
  setCheckinStatus("正在提交今日签到…");
  try {
    const result = await request("/api/me/checkins", { method: "POST", token });
    const successMessage = result.awardedPoints
      ? `签到成功，获得 ${result.awardedPoints} 积分。`
      : "今天已经签到过了。";
    checkinSummary = null;
    await loadCheckinCalendar(true);
    setCheckinStatus(`${successMessage} 当前累计 ${result.totalPoints} 积分。`);
  } catch (error) {
    if (error.status === 401) {
      clearAccountSession();
      return;
    }
    profileCheckinButton.disabled = false;
    profileCheckinButton.textContent = "重试签到";
    setCheckinStatus(`签到失败：${error.message}`, true);
  }
}

async function submitNicknameChange(event) {
  event.preventDefault();
  const token = getCommentToken();
  if (!token || !currentAccountUser) {
    profileNameStatus.textContent = "登录状态已失效，请重新登录。";
    profileNameStatus.hidden = false;
    profileNameStatus.classList.add("is-error");
    return;
  }
  const nickname = profileNicknameInput.value.trim();
  if (!nickname || nickname.length > 30) {
    profileNameStatus.textContent = "昵称不能为空且不能超过 30 个字符。";
    profileNameStatus.hidden = false;
    profileNameStatus.classList.add("is-error");
    profileNicknameInput.focus();
    return;
  }

  const saveButton = profileNameForm.querySelector('button[type="submit"]');
  saveButton.disabled = true;
  profileNameStatus.textContent = "正在保存昵称…";
  profileNameStatus.hidden = false;
  profileNameStatus.classList.remove("is-error");
  try {
    const updatedUser = await request("/api/me", {
      method: "PUT",
      body: { nickname },
      token,
    });
    if (getCommentToken() !== token || !currentAccountUser) return;
    currentAccountUser = {
      ...currentAccountUser,
      nickname: updatedUser.nickname || nickname,
      avatar: updatedUser.avatar || currentAccountUser.avatar,
      role: updatedUser.role || currentAccountUser.role,
    };
    sessionStorage.setItem(ACCOUNT_USER_KEY, JSON.stringify(currentAccountUser));
    sessionStorage.setItem(COMMENT_NAME_KEY, currentAccountUser.nickname);
    if (currentAccountUser.role === "admin") {
      sessionStorage.setItem("blog_admin_name", currentAccountUser.nickname);
      document.querySelector("#admin-user-label").textContent = `管理员：${currentAccountUser.nickname}`;
    }
    profileNickname.textContent = currentAccountUser.nickname;
    profileNameForm.hidden = true;
    profileEditTrigger.setAttribute("aria-expanded", "false");
    profileNameStatus.textContent = "昵称已更新。";
    profileNameStatus.hidden = false;
  } catch (error) {
    if (error.status === 401) {
      clearAccountSession();
      return;
    }
    profileNameStatus.textContent = `保存失败：${error.message}`;
    profileNameStatus.hidden = false;
    profileNameStatus.classList.add("is-error");
  } finally {
    saveButton.disabled = false;
  }
}

function restoreAccountSession() {
  const token = getCommentToken();
  if (!token) return;

  let cachedUser = null;
  try {
    cachedUser = JSON.parse(sessionStorage.getItem(ACCOUNT_USER_KEY) || "null");
  } catch {
    sessionStorage.removeItem(ACCOUNT_USER_KEY);
  }
  if (!cachedUser) {
    const name = sessionStorage.getItem(COMMENT_NAME_KEY) || sessionStorage.getItem("blog_admin_name");
    if (name) cachedUser = { username: name, nickname: name };
  }
  if (cachedUser) setAccountUser(cachedUser);

  request("/api/auth/me", { token })
    .then(({ user }) => {
      persistAccountUser(user);
      document.querySelectorAll(".article-comments").forEach(updateCommentFormState);
    })
    .catch((error) => {
      if (error.status === 401) {
        clearAccountSession();
      } else if (currentAccountUser) {
        setCheckinStatus(`用户信息暂不可用：${error.message}`, true);
      }
    });
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10).replaceAll("-", ".");
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" })
    .format(date)
    .replaceAll("/", ".");
}

function createTextElement(tagName, className, value) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = value || "";
  return element;
}

function safeMediaUrl(value) {
  try {
    const url = new URL(value);
    if (url.origin !== API_BASE || !url.pathname.startsWith("/uploads/")) return null;
    return url.href;
  } catch {
    return null;
  }
}

function appendArticleBody(container, content) {
  const lines = String(content || "").split(/\r?\n/);
  for (const line of lines) {
    const imageMatch = /^\[图片:(.+)\]$/.exec(line.trim());
    const videoMatch = /^\[视频:(.+)\]$/.exec(line.trim());
    const mediaUrl = safeMediaUrl((imageMatch || videoMatch || [])[1]);

    if (mediaUrl && imageMatch) {
      const image = document.createElement("img");
      image.src = mediaUrl;
      image.alt = "文章配图";
      image.loading = "lazy";
      container.append(image);
    } else if (mediaUrl && videoMatch) {
      const video = document.createElement("video");
      video.src = mediaUrl;
      video.controls = true;
      video.preload = "metadata";
      container.append(video);
    } else if (line.trim()) {
      container.append(createTextElement("p", "", line));
    }
  }
}

function renderArticles() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filtered = articles.filter((article) =>
    `${article.title} ${article.summary} ${categoryLabels[article.category] || ""}`
      .toLocaleLowerCase()
      .includes(query),
  );
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  currentPage = Math.min(currentPage, Math.max(pageCount, 1));
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageArticles = filtered.slice(start, start + PAGE_SIZE);

  articleList.replaceChildren();
  for (const article of pageArticles) {
    const card = document.createElement("details");
    card.className = "article-card";

    const summary = document.createElement("summary");
    const copy = document.createElement("span");
    copy.className = "article-copy";
    copy.append(
      createTextElement("span", "article-category", categoryLabels[article.category] || "随笔"),
      createTextElement("span", "article-title", article.title),
      createTextElement("span", "article-excerpt", article.summary),
    );
    summary.append(copy);
    summary.append(createTextElement("time", "", formatDate(article.published_at || article.created_at)));
    summary.append(createTextElement("span", "article-arrow", "↗"));

    const body = document.createElement("div");
    body.className = "article-body";
    appendArticleBody(body, article.content);
    const comments = createCommentSection(article);
    card.append(summary, body, comments);
    card.addEventListener("toggle", () => {
      if (card.open && comments.dataset.loaded !== "true") loadComments(article.id, comments);
    });
    articleList.append(card);
  }

  emptyState.hidden = filtered.length !== 0;
  articleCount.textContent = filtered.length ? `${filtered.length} 篇文章` : "";
  renderPagination(pageCount);
}

function getCommentToken() {
  return sessionStorage.getItem(COMMENT_TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
}

function updateCommentFormState(section) {
  const isLoggedIn = Boolean(getCommentToken());
  section.querySelector(".comment-login-prompt").hidden = isLoggedIn;
  section.querySelector(".comment-form").hidden = !isLoggedIn;
}

function createCommentSection(article) {
  const section = document.createElement("section");
  section.className = "article-comments";
  section.setAttribute("aria-label", `《${article.title}》的评论`);

  const heading = document.createElement("div");
  heading.className = "comments-heading";
  const title = document.createElement("h3");
  title.append(document.createTextNode("读者评论 "));
  title.append(createTextElement("span", "comment-count", "0"));
  heading.append(title, createTextElement("span", "", "文明交流，分享想法"));

  const status = createTextElement("p", "comments-status", "");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  const list = document.createElement("ul");
  list.className = "comment-list";
  const empty = createTextElement("p", "comments-empty", "还没有评论，来分享第一条想法。");
  empty.hidden = true;

  const prompt = document.createElement("div");
  prompt.className = "comment-login-prompt";
  prompt.append(
    createTextElement("p", "", "登录后即可参与讨论。"),
  );
  const loginButton = createTextElement("button", "comment-login-button", "登录后评论");
  loginButton.type = "button";
  loginButton.addEventListener("click", () => openCommentAuth(article, section));
  prompt.append(loginButton);

  const form = document.createElement("form");
  form.className = "comment-form";
  const textarea = document.createElement("textarea");
  textarea.name = "content";
  textarea.maxLength = 1000;
  textarea.required = true;
  textarea.setAttribute("aria-label", "评论内容");
  textarea.placeholder = "写下你的想法…";
  const actions = document.createElement("div");
  actions.className = "comment-form-actions";
  actions.append(createTextElement("small", "", "最多 1000 字"));
  const submit = createTextElement("button", "comment-submit", "发布评论");
  submit.type = "submit";
  actions.append(submit);
  form.append(textarea, actions);
  form.addEventListener("submit", (event) => submitComment(event, article, section));

  section.append(heading, status, list, empty, prompt, form);
  updateCommentFormState(section);
  return section;
}

async function loadComments(postId, section) {
  const status = section.querySelector(".comments-status");
  const list = section.querySelector(".comment-list");
  const empty = section.querySelector(".comments-empty");
  const count = section.querySelector(".comment-count");
  status.textContent = "正在载入评论…";
  try {
    const comments = await request(`/api/blog/posts/${encodeURIComponent(String(postId))}/comments`);
    list.replaceChildren();
    count.textContent = String(comments.length);
    for (const comment of comments) {
      const item = document.createElement("li");
      item.className = "article-comment";
      const byline = document.createElement("div");
      byline.className = "comment-byline";
      byline.append(createTextElement("span", "comment-author", comment.author_name));
      const time = createTextElement("time", "", formatDate(comment.created_at));
      time.dateTime = comment.created_at || "";
      byline.append(time);
      item.append(byline, createTextElement("p", "comment-content", comment.content));
      list.append(item);
    }
    empty.hidden = comments.length > 0;
    status.textContent = "";
    section.dataset.loaded = "true";
  } catch (error) {
    status.textContent = `评论加载失败：${error.message}`;
    section.dataset.loaded = "false";
  }
}

function openCommentAuth(article, section) {
  pendingCommentTarget = { postId: article.id, section };
  commentAuthContext.textContent = `登录后即可继续评论《${article.title}》。`;
  showCommentAuthError("");
  setCommentAuthMode("login");
  commentAuthDialog.showModal();
}

function openAccountAuth() {
  pendingCommentTarget = null;
  commentAuthContext.textContent = "登录后即可发表评论；管理员账号登录后还可管理博客文章。";
  showCommentAuthError("");
  setCommentAuthMode("login");
  commentAuthDialog.showModal();
}

function setCommentAuthMode(mode) {
  const isRegister = mode === "register";
  commentLoginForm.hidden = isRegister;
  commentRegisterForm.hidden = !isRegister;
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    const selected = button.dataset.authMode === mode;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", String(selected));
  });
  showCommentAuthError("");
}

function showCommentAuthError(message) {
  commentAuthError.textContent = message;
  commentAuthError.hidden = !message;
}

async function finishCommentAuth(result) {
  if (!result?.token || !result.user) throw new Error("登录响应无效，请重试");
  const username = result.user.nickname || result.user.username;
  sessionStorage.setItem(COMMENT_TOKEN_KEY, result.token);
  sessionStorage.setItem(COMMENT_NAME_KEY, username);
  if (result.user.role === "admin") {
    sessionStorage.setItem(TOKEN_KEY, result.token);
    sessionStorage.setItem("blog_admin_name", username);
    await loadAdminPosts();
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem("blog_admin_name");
    adminTrigger.hidden = true;
  }
  persistAccountUser(result.user);
  document.querySelectorAll(".article-comments").forEach(updateCommentFormState);
  commentAuthDialog.close();
  const target = pendingCommentTarget;
  pendingCommentTarget = null;
  if (target) {
    updateCommentFormState(target.section);
    await loadComments(target.postId, target.section);
    target.section.scrollIntoView({ behavior: "smooth", block: "center" });
    target.section.querySelector("textarea").focus({ preventScroll: true });
  }
}

async function submitComment(event, article, section) {
  event.preventDefault();
  const form = event.currentTarget;
  const textarea = form.elements.content;
  const submit = form.querySelector('button[type="submit"]');
  const content = textarea.value.trim();
  if (!content) {
    textarea.focus();
    return;
  }
  submit.disabled = true;
  section.querySelector(".comments-status").textContent = "正在发布评论…";
  try {
    await request(`/api/blog/posts/${encodeURIComponent(String(article.id))}/comments`, {
      method: "POST",
      body: { content },
      token: getCommentToken(),
    });
    form.reset();
    await loadComments(article.id, section);
  } catch (error) {
    section.querySelector(".comments-status").textContent = `评论发布失败：${error.message}`;
    if (error.status === 401) {
      clearAccountSession();
      updateCommentFormState(section);
      openCommentAuth(article, section);
    }
  } finally {
    submit.disabled = false;
  }
}

function renderPagination(pageCount) {
  pagination.replaceChildren();
  if (pageCount <= 1) return;

  for (let page = 1; page <= pageCount; page += 1) {
    const button = document.createElement("button");
    button.className = `page-button${page === currentPage ? " is-current" : ""}`;
    button.type = "button";
    button.textContent = String(page);
    button.setAttribute("aria-label", `第 ${page} 页`);
    button.setAttribute("aria-current", page === currentPage ? "page" : "false");
    button.addEventListener("click", () => {
      currentPage = page;
      renderArticles();
    });
    pagination.append(button);
  }
}

async function loadArticles() {
  articleStatus.textContent = "正在载入文章…";
  try {
    const published = await request("/api/blog/posts");
    articles = [...published, ...sampleArticles].sort((a, b) =>
      String(b.published_at || b.created_at).localeCompare(String(a.published_at || a.created_at)),
    );
    articleStatus.textContent = "";
  } catch (error) {
    articles = [...sampleArticles];
    articleStatus.textContent = `文章服务暂不可用，当前显示本地示例文章。${error.message}`;
  }
  renderArticles();
}

function showAdminError(message) {
  adminError.textContent = message;
  adminError.hidden = !message;
}

function showAdminLogin(message = "") {
  adminLogin.hidden = false;
  adminEditor.hidden = true;
  showAdminError(message);
}

function showAdminEditor(username) {
  adminLogin.hidden = true;
  adminEditor.hidden = false;
  showAdminError("");
  document.querySelector("#admin-user-label").textContent = `管理员：${username || "已登录"}`;
}

function resetArticleForm() {
  articleForm.reset();
  articleForm.elements.id.value = "";
  editingPostId = "";
  editorStatus.textContent = "";
}

function fillArticleForm(post) {
  articleForm.elements.id.value = post.id;
  articleForm.elements.title.value = post.title;
  articleForm.elements.category.value = post.category;
  articleForm.elements.summary.value = post.summary;
  articleForm.elements.content.value = post.content;
  editingPostId = post.id;
  editorStatus.textContent = post.status === "draft" ? "正在编辑草稿" : "正在编辑已发布文章";
  articleForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadAdminPosts() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) {
    adminTrigger.hidden = true;
    return false;
  }
  try {
    adminPosts = await request("/api/blog/posts?all=1", { token });
    showAdminEditor(sessionStorage.getItem("blog_admin_name"));
    renderAdminPosts();
    adminTrigger.hidden = false;
    return true;
  } catch (error) {
    adminTrigger.hidden = true;
    if (error.status === 401 || error.status === 403) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem("blog_admin_name");
      if (sessionStorage.getItem(COMMENT_TOKEN_KEY) === token) {
        sessionStorage.removeItem(COMMENT_TOKEN_KEY);
        sessionStorage.removeItem(COMMENT_NAME_KEY);
        document.querySelectorAll(".article-comments").forEach(updateCommentFormState);
      }
      showAdminLogin("登录已失效或账号没有博客管理员权限，请重新登录。");
      return false;
    }
    showAdminError(error.message);
    return false;
  }
}

function renderAdminPosts() {
  const list = document.querySelector("#admin-post-list");
  list.replaceChildren();
  if (!adminPosts.length) {
    list.append(createTextElement("p", "editor-status", "还没有文章，开始写下第一篇吧。"));
    return;
  }
  for (const post of adminPosts) {
    const button = document.createElement("button");
    button.className = "admin-post-item";
    button.type = "button";
    button.append(
      createTextElement("span", "", post.title),
      createTextElement("span", "", post.status === "published" ? "已发布" : "草稿"),
    );
    button.addEventListener("click", () => fillArticleForm(post));
    list.append(button);
  }
}

adminTrigger.addEventListener("click", () => {
  showAdminError("");
  adminDialog.showModal();
  if (sessionStorage.getItem(TOKEN_KEY)) loadAdminPosts();
  else showAdminLogin("");
});

document.querySelector("#close-admin").addEventListener("click", () => adminDialog.close());
adminDialog.addEventListener("click", (event) => {
  if (event.target === adminDialog) adminDialog.close();
});
document.querySelector("#close-comment-auth").addEventListener("click", () => commentAuthDialog.close());
commentAuthDialog.addEventListener("click", (event) => {
  if (event.target === commentAuthDialog) commentAuthDialog.close();
});
document.querySelector("#open-user-auth").addEventListener("click", (event) => {
  event.preventDefault();
  openAccountAuth();
});
profileTrigger.addEventListener("click", () => {
  const isOpen = accountProfile.classList.toggle("is-open");
  profileTrigger.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) loadCheckinCalendar();
  else profileTrigger.blur();
});
accountProfile.addEventListener("pointerenter", () => {
  profileTrigger.setAttribute("aria-expanded", "true");
  loadCheckinCalendar();
});
accountProfile.addEventListener("pointerleave", () => {
  if (!accountProfile.classList.contains("is-open") && !accountProfile.matches(":focus-within")) {
    profileTrigger.setAttribute("aria-expanded", "false");
  }
});
accountProfile.addEventListener("focusin", () => {
  profileTrigger.setAttribute("aria-expanded", "true");
  loadCheckinCalendar();
});
accountProfile.addEventListener("focusout", (event) => {
  if (!accountProfile.contains(event.relatedTarget) && !accountProfile.classList.contains("is-open")) {
    profileTrigger.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("click", (event) => {
  if (!accountProfile.contains(event.target)) {
    accountProfile.classList.remove("is-open");
    profileTrigger.setAttribute("aria-expanded", "false");
    if (accountProfile.contains(document.activeElement)) profileTrigger.blur();
  }
});
profileMonthPrev.addEventListener("click", () => changeCalendarMonth(-1));
profileMonthNext.addEventListener("click", () => changeCalendarMonth(1));
profileCheckinButton.addEventListener("click", submitDailyCheckin);
profileEditTrigger.addEventListener("click", () => {
  profileNameForm.hidden = false;
  profileEditTrigger.setAttribute("aria-expanded", "true");
  profileNicknameInput.value = currentAccountUser?.nickname || "";
  profileNameStatus.textContent = "";
  profileNameStatus.hidden = true;
  profileNameStatus.classList.remove("is-error");
  profileNicknameInput.focus();
});
profileNameCancel.addEventListener("click", () => {
  profileNameForm.hidden = true;
  profileEditTrigger.setAttribute("aria-expanded", "false");
  profileNameStatus.textContent = "";
  profileNameStatus.hidden = true;
  profileNicknameInput.value = currentAccountUser?.nickname || "";
});
profileNameForm.addEventListener("submit", submitNicknameChange);
profileLogout.addEventListener("click", () => {
  clearAccountSession();
  profileNameForm.reset();
  if (adminDialog.open) {
    adminDialog.close();
    resetArticleForm();
    showAdminLogin("");
  }
});
document.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => setCommentAuthMode(button.dataset.authMode));
});

commentLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showCommentAuthError("");
  const formData = new FormData(commentLoginForm);
  const button = commentLoginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const result = await request("/api/auth/login", {
      method: "POST",
      body: {
        username: String(formData.get("username")).trim(),
        password: String(formData.get("password")),
      },
    });
    await finishCommentAuth(result);
    commentLoginForm.reset();
  } catch (error) {
    showCommentAuthError(error.message);
  } finally {
    button.disabled = false;
  }
});

commentRegisterForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showCommentAuthError("");
  const formData = new FormData(commentRegisterForm);
  const password = String(formData.get("password"));
  if (password !== String(formData.get("confirmPassword"))) {
    showCommentAuthError("两次输入的密码不一致。");
    return;
  }
  const button = commentRegisterForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const result = await request("/api/auth/register", {
      method: "POST",
      body: {
        inviteCode: String(formData.get("inviteCode")).trim().toUpperCase(),
        username: String(formData.get("username")).trim(),
        nickname: String(formData.get("nickname")).trim(),
        password,
      },
    });
    await finishCommentAuth(result);
    commentRegisterForm.reset();
  } catch (error) {
    showCommentAuthError(error.message);
  } finally {
    button.disabled = false;
  }
});

adminLogin.addEventListener("submit", async (event) => {
  event.preventDefault();
  showAdminError("");
  const formData = new FormData(adminLogin);
  const button = adminLogin.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    const result = await request("/api/auth/login", {
      method: "POST",
      body: {
        username: String(formData.get("username")).trim(),
        password: String(formData.get("password")),
      },
    });
    if (result.user?.role !== "admin") {
      showAdminError("该账号不是平台管理员，无法管理博客文章。");
      return;
    }
    sessionStorage.setItem(TOKEN_KEY, result.token);
    sessionStorage.setItem("blog_admin_name", result.user.nickname || result.user.username);
    sessionStorage.setItem(COMMENT_TOKEN_KEY, result.token);
    sessionStorage.setItem(COMMENT_NAME_KEY, result.user.nickname || result.user.username);
    adminLogin.reset();
    await loadAdminPosts();
    persistAccountUser(result.user);
    document.querySelectorAll(".article-comments").forEach(updateCommentFormState);
  } catch (error) {
    showAdminError(error.message);
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#admin-logout").addEventListener("click", () => {
  clearAccountSession();
  resetArticleForm();
  showAdminLogin("");
});

document.querySelector("#new-post").addEventListener("click", resetArticleForm);

document.querySelectorAll("[data-save-status]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!articleForm.reportValidity()) return;
    const formData = new FormData(articleForm);
    const body = {
      id: editingPostId || undefined,
      title: String(formData.get("title")).trim(),
      category: String(formData.get("category")),
      summary: String(formData.get("summary")).trim(),
      content: String(formData.get("content")).trim(),
      status: button.dataset.saveStatus,
    };
    const isNewPost = !editingPostId;
    button.disabled = true;
    editorStatus.textContent = "正在保存…";
    try {
      await request("/api/blog/posts", {
        method: "POST",
        body,
        token: sessionStorage.getItem(TOKEN_KEY),
      });
      await loadAdminPosts();
      await loadArticles();
      if (isNewPost) resetArticleForm();
      editorStatus.textContent = body.status === "published" ? "文章已发布。" : "草稿已保存。";
    } catch (error) {
      editorStatus.textContent = `保存失败：${error.message}`;
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll("[data-upload]").forEach((button) => {
  button.addEventListener("click", () => {
    pendingUploadType = button.dataset.upload;
    mediaFile.accept = pendingUploadType === "image" ? "image/png,image/jpeg,image/webp,image/gif" : "video/mp4,video/webm,video/quicktime";
    mediaFile.click();
  });
});

mediaFile.addEventListener("change", async () => {
  const file = mediaFile.files?.[0];
  mediaFile.value = "";
  if (!file) return;
  const allowedTypes = pendingUploadType === "image"
    ? ["image/png", "image/jpeg", "image/webp", "image/gif"]
    : ["video/mp4", "video/webm", "video/quicktime"];
  if (!allowedTypes.includes(file.type)) {
    editorStatus.textContent = pendingUploadType === "image" ? "请选择 PNG、JPG、WebP 或 GIF 图片。" : "请选择 MP4、WebM 或 MOV 视频。";
    return;
  }
  const maxBytes = pendingUploadType === "image" ? 5 * 1024 * 1024 : 24 * 1024 * 1024;
  if (file.size > maxBytes) {
    editorStatus.textContent = pendingUploadType === "image" ? "图片不能超过 5 MB。" : "视频不能超过 24 MB。";
    return;
  }

  editorStatus.textContent = "正在上传媒体…";
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("读取文件失败"));
      reader.readAsDataURL(file);
    });
    const result = await request("/api/blog/media", {
      method: "POST",
      body: { dataUrl, fileName: file.name },
      token: sessionStorage.getItem(TOKEN_KEY),
    });
    const marker = pendingUploadType === "image" ? `[图片:${API_BASE}${result.url}]` : `[视频:${API_BASE}${result.url}]`;
    const textarea = articleForm.elements.content;
    const cursor = textarea.selectionStart;
    const before = textarea.value.slice(0, cursor);
    const after = textarea.value.slice(textarea.selectionEnd);
    const separator = before && !before.endsWith("\n") ? "\n" : "";
    textarea.value = `${before}${separator}${marker}\n${after}`;
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = cursor + separator.length + marker.length + 1;
    editorStatus.textContent = `${pendingUploadType === "image" ? "图片" : "视频"}已上传并插入正文。`;
  } catch (error) {
    editorStatus.textContent = `上传失败：${error.message}`;
  }
});

searchInput.addEventListener("input", () => {
  currentPage = 1;
  renderArticles();
});

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const isTyping = target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
  if (event.key === "/" && !isTyping) {
    event.preventDefault();
    searchInput.focus();
  }
});

restoreAccountSession();
if (sessionStorage.getItem(TOKEN_KEY)) loadAdminPosts();
loadArticles();
