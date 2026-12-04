import type { ApiResponse, PublicUser, UpdateProfileBody } from "../../shared/types";
import { API_BASE_URL } from "./config";

function getEl<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Element #${id} not found in the HTML`);
  return element as T;
}

const savedUser = localStorage.getItem("vvUser");
let user: PublicUser | null = savedUser ? (JSON.parse(savedUser) as PublicUser) : null;

if (!user) {
  window.location.href = "index.html";
} else {
  renderUser();
  playLoginConfetti();
}

function playLoginConfetti(): void {
  const shouldCelebrate = localStorage.getItem("vvCelebrateLogin") === "true";
  localStorage.removeItem("vvCelebrateLogin");
  if (!shouldCelebrate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const topbar = document.querySelector<HTMLElement>(".portal-topbar");
  if (!topbar) return;

  const burst = document.createElement("div");
  burst.className = "login-confetti-burst";
  burst.setAttribute("aria-hidden", "true");

  const colors = ["#c084fc", "#8b5cf6", "#f0abfc", "#f9a8d4", "#a5b4fc"];
  (["left", "right"] as const).forEach((side) => {
    for (let index = 0; index < 12; index += 1) {
      const piece = document.createElement("span");
      const distance = 38 + ((index * 37) % 106);
      piece.className = `login-confetti-piece login-confetti-piece--${side}`;
      piece.style.setProperty("--start-y", `${8 + ((index * 11) % 34)}px`);
      piece.style.setProperty("--travel-x", `${side === "left" ? distance : -distance}px`);
      piece.style.setProperty("--travel-y", `${36 + ((index * 17) % 62)}px`);
      piece.style.setProperty("--spin", `${180 + ((index * 83) % 540)}deg`);
      piece.style.setProperty("--delay", `${(index % 4) * 35}ms`);
      piece.style.setProperty("--duration", `${1050 + (index % 5) * 90}ms`);
      piece.style.setProperty("--piece-color", colors[index % colors.length]);
      burst.appendChild(piece);
    }
  });

  topbar.appendChild(burst);
  window.setTimeout(() => burst.remove(), 1800);
}

function renderUser(): void {
  if (!user) return;
  const firstName = user.name.trim().split(/\s+/)[0] || "Student";
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "S";
  const department = user.dept || "Department not set";

  getEl("welcomeName").textContent = firstName;
  getEl("bannerName").textContent = user.name;
  getEl("bannerDept").textContent = department;
  getEl("bannerUsn").textContent = user.usn || "USN not connected";
  getEl("sidebarName").textContent = user.name;
  getEl("sidebarDept").textContent = department;
  getEl("profileDisplayName").textContent = user.name;
  getEl("profileDisplayDept").textContent = department;
  getEl("profileFullName").textContent = user.name;
  getEl("profileDateOfBirth").textContent = user.dateOfBirth || "Not provided";
  getEl("profileGender").textContent = user.gender || "Not provided";
  getEl("profileBloodGroup").textContent = user.bloodGroup || "Not provided";
  getEl("profilePhone").textContent = user.phone || "Not provided";
  getEl("profileEmailDisplay").textContent = user.email || "Not provided";
  getEl("profileAddress").textContent = user.address || "Not provided";
  getEl("profileUsnDisplay").textContent = user.usn || "Not connected";
  getEl("profileAdmissionYear").textContent = user.admissionYear || "Not provided";
  getEl("profileQuota").textContent = user.quota || "Not provided";
  getEl("profileDeptDisplay").textContent = department;
  getEl("profileSection").textContent = user.section || "Not provided";
  getEl("profileProctor").textContent = user.proctor || "Not assigned";
  getEl("profileGuardianName").textContent = user.guardianName || "Not provided";
  getEl("profileGuardianRelationship").textContent = user.guardianRelationship || "Not provided";
  getEl("profileEmergencyContact").textContent = user.emergencyContact || "Not provided";
  getEl("sidebarAvatar").textContent = initials;
  getEl("topbarAvatar").textContent = initials;
  getEl("profileAvatar").textContent = initials;
}

function showSection(sectionName: string): void {
  const section = document.getElementById(`section-${sectionName}`);
  const navButton = document.querySelector<HTMLButtonElement>(`.nav-link[data-section="${sectionName}"]`);
  if (!section || !navButton) return;

  document.querySelectorAll<HTMLElement>(".portal-section").forEach((item) => {
    item.hidden = item !== section;
    item.classList.toggle("active", item === section);
  });
  document.querySelectorAll<HTMLButtonElement>(".nav-link").forEach((item) => {
    const active = item === navButton;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  const sectionLabel = navButton.cloneNode(true) as HTMLButtonElement;
  sectionLabel.querySelector(".nav-icon")?.remove();
  sectionLabel.querySelector(".nav-count")?.remove();
  getEl("currentSectionTitle").textContent = sectionLabel.textContent.trim();
  window.history.replaceState(null, "", `#${sectionName}`);
}

document.querySelectorAll<HTMLButtonElement>(".nav-link").forEach((button) => {
  button.addEventListener("click", () => showSection(button.dataset.section || "overview"));
});

document.querySelectorAll<HTMLButtonElement>("[data-go]").forEach((button) => {
  button.addEventListener("click", () => showSection(button.dataset.go || "overview"));
});

const initialSection = window.location.hash.slice(1);
if (initialSection && document.getElementById(`section-${initialSection}`)) {
  showSection(initialSection);
}

const profileMenuBtn = getEl<HTMLButtonElement>("profileMenuBtn");
const profileMenu = getEl<HTMLElement>("profileMenu");

function closeProfileMenu(): void {
  profileMenu.classList.add("hidden");
  profileMenuBtn.setAttribute("aria-expanded", "false");
}

profileMenuBtn.addEventListener("click", () => {
  const isExpanded = profileMenuBtn.getAttribute("aria-expanded") === "true";
  profileMenu.classList.toggle("hidden", isExpanded);
  profileMenuBtn.setAttribute("aria-expanded", String(!isExpanded));
});

document.addEventListener("click", (event: MouseEvent) => {
  const target = event.target;
  if (!(target instanceof Element) || !target.closest(".profile-menu")) closeProfileMenu();
});

const editProfileForm = getEl<HTMLFormElement>("editProfileForm");
const profileName = getEl<HTMLInputElement>("profileName");
const profileUsn = getEl<HTMLInputElement>("profileUsn");
const profileDateOfBirth = getEl<HTMLInputElement>("profileDateOfBirthInput");
const profileGender = getEl<HTMLSelectElement>("profileGenderInput");
const profileBloodGroup = getEl<HTMLSelectElement>("profileBloodGroupInput");
const profilePhone = getEl<HTMLInputElement>("profilePhoneInput");
const profileEmail = getEl<HTMLInputElement>("profileEmail");
const profileAdmissionYear = getEl<HTMLInputElement>("profileAdmissionYearInput");
const profileQuota = getEl<HTMLSelectElement>("profileQuotaInput");
const profileDept = getEl<HTMLInputElement>("profileDept");
const profileSection = getEl<HTMLInputElement>("profileSectionInput");
const profileProctor = getEl<HTMLInputElement>("profileProctorInput");
const profileGuardianName = getEl<HTMLInputElement>("profileGuardianNameInput");
const profileGuardianRelationship = getEl<HTMLSelectElement>("profileGuardianRelationshipInput");
const profileEmergencyContact = getEl<HTMLInputElement>("profileEmergencyContactInput");
const profileAddress = getEl<HTMLTextAreaElement>("profileAddressInput");
const profileMessage = getEl<HTMLParagraphElement>("profileMessage");
const profileEditTitle = getEl<HTMLHeadingElement>("profileEditTitle");
const profileEditGroups = Array.from(
  document.querySelectorAll<HTMLFieldSetElement>(".profile-edit-group")
);

function resetProfileForm(): void {
  if (!user) return;
  profileName.value = user.name;
  profileUsn.value = user.usn || "";
  profileDateOfBirth.value = user.dateOfBirth || "";
  profileGender.value = user.gender || "";
  profileBloodGroup.value = user.bloodGroup || "";
  profilePhone.value = user.phone || "";
  profileEmail.value = user.email || "";
  profileAdmissionYear.value = user.admissionYear || "";
  profileQuota.value = user.quota || "";
  profileDept.value = user.dept || "";
  profileSection.value = user.section || "";
  profileProctor.value = user.proctor || "";
  profileGuardianName.value = user.guardianName || "";
  profileGuardianRelationship.value = user.guardianRelationship || "";
  profileEmergencyContact.value = user.emergencyContact || "";
  profileAddress.value = user.address || "";
}

type ProfileEditGroup = "basic" | "academic" | "guardian" | "all";

function openProfileEditor(group: ProfileEditGroup): void {
  showSection("profile");
  resetProfileForm();
  profileMessage.textContent = "";
  profileMessage.className = "";
  profileEditTitle.textContent = {
    basic: "Edit basic information",
    academic: "Edit institutional record",
    guardian: "Edit emergency contact",
    all: "Edit account details",
  }[group];

  profileEditGroups.forEach((fieldset) => {
    const visible = group === "all" || fieldset.dataset.profileGroup === group;
    fieldset.hidden = !visible;
    fieldset.disabled = !visible;
  });
  editProfileForm.classList.remove("hidden");
  editProfileForm.scrollIntoView({ behavior: "smooth", block: "center" });

  const activeGroup = group === "all" ? "basic" : group;
  editProfileForm
    .querySelector<HTMLElement>(
      `.profile-edit-group[data-profile-group="${activeGroup}"] input, .profile-edit-group[data-profile-group="${activeGroup}"] select, .profile-edit-group[data-profile-group="${activeGroup}"] textarea`
    )
    ?.focus();
}

function closeProfileEditor(): void {
  editProfileForm.classList.add("hidden");
  profileEditGroups.forEach((fieldset) => {
    fieldset.hidden = true;
    fieldset.disabled = true;
  });
  profileMessage.textContent = "";
  profileMessage.className = "";
}

getEl("editProfileBtn").addEventListener("click", () => {
  closeProfileMenu();
  openProfileEditor("all");
});

document.querySelectorAll<HTMLButtonElement>("[data-edit-group]").forEach((button) => {
  const group = button.dataset.editGroup;
  if (group === "basic" || group === "academic" || group === "guardian") {
    button.addEventListener("click", () => openProfileEditor(group));
  }
});

getEl("cancelEditBtn").addEventListener("click", () => {
  closeProfileEditor();
});

editProfileForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  if (!user) return;
  profileMessage.textContent = "";
  profileMessage.className = "";

  const data: UpdateProfileBody = {
    name: profileName.value.trim(),
    usn: profileUsn.value.trim().toUpperCase(),
    email: profileEmail.value.trim(),
    dept: profileDept.value.trim(),
    dateOfBirth: profileDateOfBirth.value,
    gender: profileGender.value,
    bloodGroup: profileBloodGroup.value,
    phone: profilePhone.value.trim(),
    address: profileAddress.value.trim(),
    admissionYear: profileAdmissionYear.value,
    quota: profileQuota.value,
    section: profileSection.value.trim(),
    proctor: profileProctor.value.trim(),
    guardianName: profileGuardianName.value.trim(),
    guardianRelationship: profileGuardianRelationship.value,
    emergencyContact: profileEmergencyContact.value.trim(),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(user.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = (await response.json()) as ApiResponse;
    if (!response.ok) {
      profileMessage.textContent = result.message;
      profileMessage.className = "error";
      return;
    }
    if (!result.user) throw new Error("The server did not return the updated profile.");

    user = result.user;
    localStorage.setItem("vvUser", JSON.stringify(user));
    renderUser();
    closeProfileEditor();
  } catch {
    profileMessage.textContent = "Cannot update your profile. Please try again.";
    profileMessage.className = "error";
  }
});

const deleteForm = getEl<HTMLFormElement>("deleteForm");
const deletePassword = getEl<HTMLInputElement>("deletePassword");
const deleteMessage = getEl<HTMLParagraphElement>("deleteMessage");

function logOut(): void {
  localStorage.removeItem("vvUser");
  window.location.href = "index.html";
}

getEl("logoutBtn").addEventListener("click", logOut);
getEl("logoutMenuBtn").addEventListener("click", logOut);

getEl("deleteBtn").addEventListener("click", () => {
  closeProfileMenu();
  if (!window.confirm("Are you sure you want to permanently delete your account?")) return;
  showSection("profile");
  deleteForm.classList.remove("hidden");
  deletePassword.focus();
});

getEl("cancelDeleteBtn").addEventListener("click", () => {
  deleteForm.reset();
  deleteForm.classList.add("hidden");
  deleteMessage.textContent = "";
  deleteMessage.className = "";
});

deleteForm.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();
  if (!user) return;
  deleteMessage.textContent = "";
  deleteMessage.className = "";

  try {
    const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(user.id)}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: deletePassword.value }),
    });
    const result = (await response.json()) as { message: string };
    if (!response.ok) {
      deleteMessage.textContent = result.message;
      deleteMessage.className = "error";
      return;
    }
    localStorage.removeItem("vvUser");
    window.location.href = "index.html";
  } catch {
    deleteMessage.textContent = "Cannot reach the server. Is it running?";
    deleteMessage.className = "error";
  }
});

const preferencesKey = "vvPortalPreferences";
type PortalPreferences = {
  theme: "dark" | "light";
  emailAlerts: boolean;
  smsAlerts: boolean;
  language: string;
};

function loadPreferences(): PortalPreferences {
  const rawPreferences = localStorage.getItem(preferencesKey);
  if (!rawPreferences) return { theme: "dark", emailAlerts: true, smsAlerts: false, language: "English" };
  try {
    const parsed = JSON.parse(rawPreferences) as Partial<PortalPreferences>;
    return {
      theme: parsed.theme === "light" ? "light" : "dark",
      emailAlerts: typeof parsed.emailAlerts === "boolean" ? parsed.emailAlerts : true,
      smsAlerts: typeof parsed.smsAlerts === "boolean" ? parsed.smsAlerts : false,
      language: parsed.language === "Kannada" ? "Kannada" : "English",
    };
  } catch {
    return { theme: "dark", emailAlerts: true, smsAlerts: false, language: "English" };
  }
}

let preferences = loadPreferences();
const themeToggle = getEl<HTMLInputElement>("themeToggle");
const emailAlertsToggle = getEl<HTMLInputElement>("emailAlertsToggle");
const smsAlertsToggle = getEl<HTMLInputElement>("smsAlertsToggle");
const languageSelect = getEl<HTMLSelectElement>("languageSelect");

function applyPreferences(): void {
  document.body.classList.toggle("light-mode", preferences.theme === "light");
  themeToggle.checked = preferences.theme === "dark";
  emailAlertsToggle.checked = preferences.emailAlerts;
  smsAlertsToggle.checked = preferences.smsAlerts;
  languageSelect.value = preferences.language;
}

function savePreferences(): void {
  localStorage.setItem(preferencesKey, JSON.stringify(preferences));
  applyPreferences();
}

applyPreferences();
themeToggle.addEventListener("change", () => {
  preferences.theme = themeToggle.checked ? "dark" : "light";
  savePreferences();
});
emailAlertsToggle.addEventListener("change", () => {
  preferences.emailAlerts = emailAlertsToggle.checked;
  savePreferences();
});
smsAlertsToggle.addEventListener("change", () => {
  preferences.smsAlerts = smsAlertsToggle.checked;
  savePreferences();
});
languageSelect.addEventListener("change", () => {
  preferences.language = languageSelect.value;
  savePreferences();
});

document.querySelectorAll<HTMLButtonElement>(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter || "all";
    document.querySelectorAll<HTMLButtonElement>(".filter-chip").forEach((chip) => {
      chip.classList.toggle("selected", chip === button);
      chip.setAttribute("aria-pressed", String(chip === button));
    });
    document.querySelectorAll<HTMLElement>(".notification-card").forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
});
document.querySelectorAll<HTMLButtonElement>(".filter-chip").forEach((button) => {
  button.setAttribute("aria-pressed", String(button.classList.contains("selected")));
});

getEl<HTMLFormElement>("supportForm").addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();
  getEl<HTMLParagraphElement>("supportMessageStatus").textContent =
    "This form is a preview and did not send a request. Please contact your college administrator to report this issue.";
});
