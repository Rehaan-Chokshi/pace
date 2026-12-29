import PublicPage,{Contact} from "../PublicPage";
export const metadata={title:"Privacy policy · Pace"};
export default function Privacy(){
 return <PublicPage title="Privacy policy">
 <p>Pace is an independent CAT study planner operated by Rehaan Chokshi. This policy explains what happens when you sign in, save study plans or connect Google Calendar.</p>
 <h2>Account and study data</h2>
 <p>Google Sign-In provides account information such as your identifier, email address, name and profile picture to Supabase Authentication. Pace uses your account to keep your plans separate and uses session cookies to keep you signed in.</p>
 <p>Supabase stores your account, tasks, deadlines, priorities, lessons and completion records. Pace uses them to schedule sessions, carry forward flexible tasks and show your progress.</p>
 <h2>Timetable imports</h2>
 <p>Uploaded timetable files are read in your browser. Public timetable links may be fetched through our server. Use only public links without personal access codes. The importer saves the lessons you confirm, not a copy of the source page.</p>
 <h2>Optional Google Calendar access</h2>
 <p>Connecting Calendar is a separate choice. While connected, Pace can sync each morning in Indian Standard Time even when your dashboard is closed, and refresh while you use the dashboard. Pace requests free/busy access to check occupied time intervals on your primary calendar. It uses those intervals to avoid conflicts and show busy blocks in your dashboard. The scheduler does not request titles, descriptions or guests from your primary calendar.</p>
 <p>Pace also requests permission to create secondary calendars and manage events on calendars it creates. It creates a Pace calendar, reads existing Pace entries to avoid duplicates, and adds, updates or removes upcoming study events as your plan changes. Task names, times, reminders and event identifiers are sent to Google. Anyone you share that calendar with may see its entries.</p>
 <h2>Storage and sharing</h2>
 <p>Pace stores an encrypted Google refresh token, a calendar identifier and sync information in Supabase. Its server uses the token to renew access. Busy intervals are processed for scheduling and returned to your dashboard. Pace does not save them as a separate calendar history.</p>
 <p>Vercel hosts the app and processes requests. Supabase provides authentication and storage. Google provides sign-in and Calendar services. These providers may process technical data such as IP addresses, request times and error logs. Pace does not sell Google user data, use it for advertising or use it to train AI models.</p>
 <p>Pace’s use and transfer of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>
 <h2>Disconnecting and deleting data</h2>
 <p>In the dashboard, select Google Calendar → Disconnect to remove the saved connection, including the encrypted refresh token. You can also revoke access in <a href="https://myaccount.google.com/connections">Google Account connections</a>. Existing events remain in Google Calendar until you remove them there.</p>
 <p>Signing out does not delete your account. Pace keeps your saved study records until you delete them where controls are available or request deletion. To request access, corrections or deletion of your account and associated data, email <Contact/> from your sign-in address. Include only the request, never passwords or tokens. After verifying ownership, the operator will remove the requested records from active storage. Provider backups and logs may remain until their retention periods expire.</p>
 <h2>Questions and updates</h2>
 <p>Contact <Contact/> about privacy. Changes to this policy will appear here with a revised date.</p>
 </PublicPage>;
}

