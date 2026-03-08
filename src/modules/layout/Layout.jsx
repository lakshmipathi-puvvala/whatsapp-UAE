import Sidebar from './Sidebar'
import { useClerkSync } from '../../hooks/useClerkSync'

export default function Layout({ children }) {
    // Sync Clerk user profile → Convex on every sign-in
    useClerkSync()

    return (
        <div className="flex min-h-screen bg-[#0a0f1e]">
            <Sidebar />
            <main className="flex-1 ml-64 min-h-screen overflow-auto">
                {children}
            </main>
        </div>
    )
}
