"use strict";

const siteRoot = new URL("../", document.currentScript.src);
const ui = {
  catalog: document.querySelector("#catalog-layout"),
  notice: document.querySelector("#catalog-notice"),
  noticeText: document.querySelector("#catalog-notice-text"),
  previewHelp: document.querySelector("#preview-help"),
  topics: document.querySelector("#topic-controls"),
  search: document.querySelector("#search"),
  type: document.querySelector("#type-filter"),
  title: document.querySelector("#results-title"),
  count: document.querySelector("#results-count"),
  reset: document.querySelector("#reset"),
  list: document.querySelector("#resource-list"),
  empty: document.querySelector("#empty-state"),
  emptyText: document.querySelector("#empty-state-text"),
  emptyHelp: document.querySelector("#empty-state-help"),
  template: document.querySelector("#resource-template"),
};

let topics = [];
let activeTopic = "";

function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function normalize(text) {
  return text.normalize("NFKC").toLowerCase().trim();
}

function showNotice(message, showPreviewHelp = false) {
  ui.noticeText.textContent = message;
  ui.previewHelp.hidden = !showPreviewHelp;
  ui.notice.hidden = !message;
}

async function readJson(path) {
  const response = await fetch(new URL(path, siteRoot));
  if (!response.ok) {
    throw new Error(path + " 请求失败（HTTP " + response.status + "）");
  }
  return response.json();
}

function readResource(entry, topic, types) {
  const { title, description, type, url, keywords = [], source = "", download = false } = entry;
  if (!isText(title) || !isText(description) || !isText(url) || !types.has(type)) {
    throw new Error("资料需填写标题、说明、链接和已登记的类型");
  }
  if (!Array.isArray(keywords) || !keywords.every(isText) ||
      typeof source !== "string" || typeof download !== "boolean") {
    throw new Error("资料的关键词、来源或下载字段格式有误");
  }

  const href = url.trim();
  const target = new URL(href, siteRoot);
  const external = /^https?:\/\//i.test(href);
  const local = !external && !href.startsWith("/") && target.href.startsWith(siteRoot.href);
  if ((!external && !local) || (download && !local)) {
    throw new Error("资料需使用站内相对路径或完整的网页地址，下载条目需指向站内文件");
  }

  const typeLabel = types.get(type);
  return {
    title,
    description,
    type,
    typeLabel,
    url: target.href,
    source,
    download,
    searchText: normalize([title, description, topic.title, typeLabel, source, ...keywords].join(" ")),
  };
}

async function readTopic(topic, types) {
  const entries = await readJson("data/modules/" + topic.id + ".json");
  if (!Array.isArray(entries)) {
    throw new Error("专题文件必须包含一个资料数组");
  }
  return { ...topic, resources: entries.map((entry) => readResource(entry, topic, types)) };
}

function addTopicButton(id, title, count) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "topic-button";
  button.dataset.topic = id;
  button.setAttribute("aria-label", title + "，" + count + " 项");
  const label = document.createElement("span");
  label.textContent = title;
  const total = document.createElement("span");
  total.className = "topic-count";
  total.textContent = count;
  button.append(label, total);
  button.addEventListener("click", () => {
    activeTopic = id;
    renderResults();
  });
  ui.topics.append(button);
}

function renderResource(resource) {
  const item = ui.template.content.firstElementChild.cloneNode(true);
  const link = item.querySelector(".resource-link");
  const detail = item.querySelector(".resource-detail");
  item.dataset.type = resource.type;
  link.href = resource.url;
  item.querySelector(".resource-title").textContent = resource.title;
  item.querySelector(".resource-description").textContent = resource.description;
  item.querySelector(".resource-type").textContent = resource.typeLabel;
  if (resource.download) {
    link.download = "";
  }
  detail.textContent = [resource.source, resource.download ? "下载文件" : ""].filter(Boolean).join(" · ");
  detail.hidden = !detail.textContent;
  return item;
}

function renderResults() {
  const query = normalize(ui.search.value);
  const terms = query ? query.split(/\s+/) : [];
  const selected = topics.find((topic) => topic.id === activeTopic);
  const visibleTopics = selected ? [selected] : topics;
  const filterType = ui.type.value;
  const matching = visibleTopics.flatMap((topic) => topic.resources).filter((resource) =>
    (!filterType || resource.type === filterType) &&
    terms.every((term) => resource.searchText.includes(term)),
  );

  for (const button of ui.topics.children) {
    button.setAttribute("aria-pressed", String(button.dataset.topic === activeTopic));
  }
  ui.title.textContent = selected ? selected.title : "全部资料";
  ui.count.textContent = "共 " + matching.length + " 项";
  ui.reset.hidden = !activeTopic && !query && !filterType;
  ui.list.replaceChildren(...matching.map(renderResource));
  ui.list.hidden = matching.length === 0;
  ui.empty.hidden = matching.length > 0;
  ui.emptyText.textContent = query || filterType ? "没有匹配的资料。试试其他关键词或类型。" : "这里还没有资料。";
  ui.emptyHelp.hidden = Boolean(query || filterType);
}

async function init() {
  if (siteRoot.protocol === "file:") {
    showNotice("请通过本地 HTTP 服务打开资料目录。", true);
    return;
  }

  showNotice("正在读取资料…");
  try {
    const catalog = await readJson("data/catalog.json");
    const types = new Map(Object.entries(catalog.types));
    const definition = catalog.topics;
    if (!Array.isArray(definition) ||
        !definition.every((topic) => isText(topic.id) && /^[a-z][a-z0-9-]*$/.test(topic.id) && isText(topic.title)) ||
        new Set(definition.map((topic) => topic.id)).size !== definition.length ||
        ![...types.values()].every(isText)) {
      throw new Error("专题或资料类型的登记格式有误");
    }

    const loaded = await Promise.allSettled(definition.map((topic) => readTopic(topic, types)));
    const unavailable = [];
    loaded.forEach((result, index) => {
      if (result.status === "fulfilled") {
        topics.push(result.value);
      } else {
        unavailable.push(definition[index].title);
        console.error("无法读取专题 " + definition[index].id, result.reason);
      }
    });
    showNotice(unavailable.length ? "暂时无法读取「" + unavailable.join("、") + "」专题。" : "");
    if (!topics.length && unavailable.length) {
      return;
    }

    addTopicButton("", "全部资料", topics.reduce((total, topic) => total + topic.resources.length, 0));
    topics.forEach((topic) => addTopicButton(topic.id, topic.title, topic.resources.length));
    for (const [id, label] of types) {
      ui.type.append(new Option(label, id));
    }

    ui.search.addEventListener("input", renderResults);
    ui.type.addEventListener("change", renderResults);
    ui.reset.addEventListener("click", () => {
      activeTopic = "";
      ui.search.value = "";
      ui.type.value = "";
      renderResults();
      ui.search.focus({ preventScroll: true });
    });

    renderResults();
    ui.catalog.hidden = false;
    if (location.hash === "#catalog") {
      document.getElementById("catalog").scrollIntoView();
    }
  } catch (error) {
    console.error("无法读取资料目录", error);
    showNotice("资料目录加载失败，请刷新页面后重试。");
  }
}

init();
