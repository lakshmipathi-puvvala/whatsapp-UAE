import { createContext, useContext } from 'react'
import { useQuery } from 'convex/react'
import { useUser } from '@clerk/react'
import { api } from '../../convex/_generated/api'

const AppContext = createContext(null)

export function AppProvider({ children }) {
    const { user } = useUser()
    const clerkId = user?.id

    // Resolve Clerk user → Convex userId
    const convexUser = useQuery(
        api.users.getByClerkId,
        clerkId ? { clerkId } : "skip"
    )
    const userId = convexUser?._id

    // Fetch data scoped to this user
    const conversations = useQuery(
        api.conversations.list,
        userId ? { userId } : "skip"
    ) ?? []

    const settings = useQuery(
        api.settings.getPublic,
        userId ? { userId } : "skip"
    )

    const loading = convexUser === undefined || conversations === undefined || settings === undefined

    return (
        <AppContext.Provider value={{
            userId,         // ← Available everywhere for mutations/actions
            convexUser,
            conversations,
            settings,
            loading,
        }}>
            {children}
        </AppContext.Provider>
    )
}

export const useApp = () => useContext(AppContext)
