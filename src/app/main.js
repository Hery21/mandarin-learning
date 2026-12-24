import "./lesson-list.js";
import "./progress.js";
import { openNextLesson } from "./lesson.js";
import { load } from "./store.js";
import { showTab } from "./tabs.js";
import { drawDueCount } from "./words.js";

load();
drawDueCount();
if (!openNextLesson()) showTab("path");
