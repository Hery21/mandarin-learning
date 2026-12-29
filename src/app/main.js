import "./check.js";
import "./lesson-list.js";
import "./today.js";
import "./words.js";
import { drawDueCount } from "./due-count.js";
import { load } from "./store.js";
import { showTab } from "./tabs.js";

load();
drawDueCount();
showTab("today");
