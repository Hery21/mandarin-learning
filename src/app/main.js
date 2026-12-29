import "./lesson-list.js";
import "./progress.js";
import "./words.js";
import { openNextLesson } from "./lesson.js";
import { load } from "./store.js";
import { showTab } from "./tabs.js";
import { drawDueCount } from "./due-count.js";

load();
drawDueCount();
if (!openNextLesson()) showTab("path");
