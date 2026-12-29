import Link from "next/link";
import PublicPage,{Contact} from "../PublicPage";
export const metadata={title:"Terms of service · Pace"};
export default function Terms(){
 return <PublicPage title="Terms of service">
 <p>These terms cover your use of Pace, an independent study planner operated by Rehaan Chokshi. By using Pace you agree to these terms. Read the <Link href="/privacy">privacy policy</Link> to understand how Pace handles your data.</p>
 <h2>Planning your studies</h2>
 <p>Pace suggests study times based on routines, tasks and lessons. Check the plan against your actual commitments and confirm exam dates with official sources. Pace does not guarantee reminder delivery, exam results or admission. It is independent of IMS and the CAT exam organizers.</p>
 <h2>Your account</h2>
 <p>Use an account you are authorized to use. Keep your sign-in secure and enter only material you have permission to use. You retain ownership of your content and allow Pace to process it to provide the planner. Do not attempt to access another person’s data, disrupt the service or misuse its integrations.</p>
 <h2>Calendar changes</h2>
 <p>When you connect Google Calendar, you authorize Pace to check availability and manage events in the calendar Pace creates. Sync can replace edits to generated events. Update your tasks in Pace and review your calendar after changes. Disconnecting stops future syncs and leaves existing events in place.</p>
 <h2>Availability and leaving Pace</h2>
 <p>Features may change or become unavailable. Keep a separate copy of critical deadlines. You may stop using Pace at any time. To request account deletion or report a problem, email <Contact/>.</p>
 </PublicPage>;
}
