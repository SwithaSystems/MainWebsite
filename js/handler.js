const SERVICE_RECOMMENDATIONS = {
  "Finance / Banking": ["Secure web platforms", "Mobile banking apps", "AI risk insights"],
  Healthcare: ["Patient web portals", "Healthcare mobile apps", "AI triage assistants"],
  "E-commerce": ["Web platforms", "Mobile apps", "AI recommendations"],
  Education: ["Learning management platforms", "Student mobile apps", "AI tutoring workflows"],
  Other: ["Web development", "Mobile app development", "UI/UX design", "AI solutions"]
};

const KEYWORD_MAP = {
  app: ["Mobile app development", "Cross-platform product delivery"],
  apps: ["Mobile app development", "Cross-platform product delivery"],
  website: ["Web development", "Responsive web platforms"],
  web: ["Web development", "Custom web applications"],
  ai: ["AI solutions", "Intelligent workflow automation"],
  ml: ["AI solutions", "Predictive intelligence features"]
};

export function getServicesForSector(sector) {
  return SERVICE_RECOMMENDATIONS[sector] || SERVICE_RECOMMENDATIONS.Other;
}

export function inferServicesFromText(text) {
  if (!text) return [];

  const normalized = text.toLowerCase();
  const found = new Set();

  Object.entries(KEYWORD_MAP).forEach(([keyword, services]) => {
    if (normalized.includes(keyword)) {
      services.forEach((item) => found.add(item));
    }
  });

  return [...found];
}

export function validateLeadField(field, value) {
  const trimmed = (value || "").trim();

  if (!trimmed) {
    return { valid: false, error: `${field} is required.` };
  }

  if (field === "Name" && trimmed.length < 2) {
    return { valid: false, error: "Please enter your full name." };
  }

  if (field === "Email") {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(trimmed)) {
      return { valid: false, error: "Please enter a valid email address." };
    }
  }

  if (field === "Phone") {
    const digits = trimmed.replace(/[^\d]/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return { valid: false, error: "Please enter a valid phone number." };
    }
  }

  return { valid: true, value: trimmed };
}
