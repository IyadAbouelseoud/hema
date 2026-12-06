# Case-type coverage in year one: feasibility check (6 Dec 2026)

## The solution that was built (PR 20)
Year one needs practical exposure to five case types. When the trainee's office lacks one, the هيئة **assigns** a two-month «تدريب تكميلي» at another same-city office.

## Verdict: the goal is sound, the mechanism was not
| Issue | Why it fails as built |
|---|---|
| Power to compel | The هيئة approves plans and supervises training (Exec Reg Arts 28–34). Nothing there lets it order a private firm to host another firm's trainee. |
| Employment | Art. 29 makes training a Labor Law contract with the home office. Work for another employer needs the worker's written consent (Labor Law Art. 58, assignment to another place/employer). |
| Confidentiality and conflicts | Firms in one city often act on opposite sides. A visiting trainee from a rival firm needs a conflict check and a confidentiality undertaking. |
| Liability and supervision | Who signs off the sessions at the host? Who is answerable for errors? Not defined. |
| Host capacity | The supervisor cap (Art. 30) and host workload were ignored. A host could be "assigned" without limit. |
| Who pays | Not defined. |
| No host in the city | Fallback was vague ("court attendance with an authority supervisor"). |

## Precedents
- SCFHS residency rotations: rotations to other sites run under affiliation agreements between accredited sites; the commission accredits, it does not order a hospital.
- England and Wales, SRA Qualifying Work Experience: up to four organisations may each confirm part of the two years, by agreement. https://www.sra.org.uk/qwe
- Secondments in firms are tripartite: home employer keeps the contract and pay, host supervises day-to-day work.

## Upgraded design (applied)
1. **Host offices opt in** with a capacity (`Office.hosting.capacity`). Incentive: counts toward the accredited badge and match priority.
2. **Tripartite agreement**: home office signs (stays employer, keeps paying, GOSI unchanged); trainee consents and signs confidentiality; host signs and names the supervisor who signs off those sessions; host runs a conflict check (no case against the home office's clients).
3. **The هيئة approves**, once all four items are done. A proposed agreement is not coverage, so the risk score still counts it.
4. Up to 2 months per case type (`PLACEMENT_MAX_MONTHS`).
5. **Fallback**: no free host in the city → «عيادة المساعدة القانونية بالهيئة», supervised by a volunteer lawyer (no conflict check needed).
6. Inspector checklist gains a host-office item.

Open for lawyers: confirm the five case types and whether a ministerial circular is needed for clinic hosting.
