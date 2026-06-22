// ─────────────────────────────────────────────────────────────────────────
// triggerEmergencyAlert.js
//
// Fires the FULL emergency response automatically — no manual screen
// visits, tab switches, or button clicks required. Call this directly
// from wherever the Emergency sign/gesture is detected (App.jsx's onSOS
// handler), and by the time the person sees any UI, the alert has
// already gone out.
//
// What it does, in order:
//   1. Captures current GPS location
//   2. Speaks "I need help" aloud (uiLang-aware)
//   3. Opens a WhatsApp message (pre-filled with location) for every
//      saved emergency contact
//   4. Returns a result object so the caller can show a confirmation UI
// ─────────────────────────────────────────────────────────────────────────

const CONTACTS_KEY = "signbridge_emergency_contacts";

function getSavedContacts() {
  try {
    return JSON.parse(localStorage.getItem(CONTACTS_KEY) || "[]");
  } catch {
    return [];
  }
}

function speakEmergency(uiLang = "en") {
  if (!window.speechSynthesis) return;
  const phrase =
    uiLang === "ta" ? "எனக்கு உதவி தேவை, உடனடியாக உதவுங்கள்" :
    uiLang === "hi" ? "मुझे मदद चाहिए, कृपया तुरंत सहायता करें" :
    "I need help, please assist me immediately";
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(phrase);
  utter.lang   = uiLang === "ta" ? "ta-IN" : uiLang === "hi" ? "hi-IN" : "en-IN";
  utter.rate   = 0.88;
  utter.volume = 1.0;
  window.speechSynthesis.speak(utter);
}

function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ error: "Geolocation not supported on this device" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude.toFixed(6),
        lng: pos.coords.longitude.toFixed(6),
        accuracy: Math.round(pos.coords.accuracy),
      }),
      (err) => resolve({ error: err.message || "Location unavailable" }),
      { timeout: 10000, enableHighAccuracy: true }
    );
  });
}

/**
 * Triggers the full automatic emergency alert flow.
 * @param {Object} options
 * @param {string} options.uiLang - "en" | "ta" | "hi", for the spoken message
 * @returns {Promise<{ location, contactsNotified, error? }>}
 */
export async function triggerEmergencyAlert({ uiLang = "en" } = {}) {
  // Speak immediately — don't wait on location/network for this part.
  speakEmergency(uiLang);

  const location = await getLocation();
  const contacts = getSavedContacts();

  if (!contacts.length) {
    // No contacts saved yet — still return location so the UI can show
    // "add a contact" guidance, but there's nothing to message.
    return { location, contactsNotified: [], error: "No emergency contacts saved" };
  }

  const mapsUrl = location?.lat
    ? `https://maps.google.com/?q=${location.lat},${location.lng}`
    : "Location unavailable";

  const message = encodeURIComponent(
    `EMERGENCY ALERT from SignBridge\n\nI need immediate help!\n\nMy location: ${mapsUrl}\n\nPlease contact me or send help immediately.\n\n— Sent automatically via SignBridge Emergency System`
  );

  const notified = [];

  // Open a WhatsApp tab per contact, staggered slightly so the browser
  // doesn't block them as popups.
  contacts.forEach((contact, i) => {
    const digits = (contact.phone || "").replace(/\D/g, "");
    if (digits.length < 8) {
      // Skip numbers too short to be WhatsApp-reachable (e.g. 3-digit
      // emergency lines like 100/108) instead of opening a broken
      // wa.me/ URL with an empty/invalid number.
      console.warn(`[triggerEmergencyAlert] Skipping "${contact.name}" — phone "${contact.phone}" isn't WhatsApp-reachable.`);
      return;
    }
    notified.push(contact);
    setTimeout(() => {
      const waUrl = `https://wa.me/${digits}?text=${message}`;
      console.log(`[triggerEmergencyAlert] Opening WhatsApp for ${contact.name} (${digits})`);
      window.open(waUrl, "_blank");
    }, i * 600);
  });

  if (!notified.length) {
    console.warn("[triggerEmergencyAlert] No WhatsApp-reachable contacts found among saved contacts.");
  }

  return { location, contactsNotified: notified };
}