import { StatusPill, type PillColor } from "@/components/ui/status-pill";

// Static, clearly fictional rows that show the product's shape on the login page.
const ROWS: { name: string; phone: string; status: string; color: PillColor; recruiter: string; follow: string }[] = [
  { name: "Alex Sample", phone: "(312) 555-0101", status: "Interested", color: "green", recruiter: "Rita", follow: "Today" },
  { name: "Jordan Testman", phone: "(214) 555-0102", status: "Texted", color: "blue", recruiter: "Sam", follow: "Tue" },
  { name: "Casey Placeholder", phone: "(404) 555-0103", status: "Application sent", color: "lavender", recruiter: "Rita", follow: "—" },
  { name: "Morgan Fakely", phone: "(713) 555-0104", status: "Call later", color: "peach", recruiter: "Sam", follow: "Thu" },
  { name: "Riley Example", phone: "(602) 555-0105", status: "Hired", color: "gold", recruiter: "Rita", follow: "—" },
];

export function ProductPreview() {
  return (
    <div className="overflow-x-auto rounded-card border border-hairline bg-surface" aria-hidden="true">
      <table className="w-full min-w-[640px] text-dense">
        <thead className="bg-surface-soft text-left">
          <tr className="border-b border-hairline">
            {["Name", "Phone", "Status", "Recruiter", "Follow-up"].map((h) => (
              <th key={h} className="text-label px-4 py-3 text-muted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.phone} className="border-b border-hairline last:border-0">
              <td className="px-4 py-3 text-ink">{row.name}</td>
              <td className="px-4 py-3 font-mono text-body">{row.phone}</td>
              <td className="px-4 py-3">
                <StatusPill color={row.color}>{row.status}</StatusPill>
              </td>
              <td className="px-4 py-3 text-body">{row.recruiter}</td>
              <td className="px-4 py-3 text-body">{row.follow}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
