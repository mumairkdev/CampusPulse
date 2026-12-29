export function workEventLabel(event) {
  switch (event.event_kind) {
    case "returned": return "Management returned the fix to " + (event.faculty_name || "faculty");
    case "requested": return "Extension requested until " + event.event_date;
    case "approved": return "Extension approved until " + event.event_date;
    case "declined": return "Extension declined for " + event.event_date;
    default: return null;
  }
}
