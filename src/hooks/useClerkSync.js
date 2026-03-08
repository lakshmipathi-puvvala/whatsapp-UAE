import { useEffect } from 'react'
import { useUser } from '@clerk/react'
import { useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'

/**
 * useClerkSync — automatically saves/updates the Clerk user profile
 * to Convex every time the user signs in.
 * Call this once near the top of your app (inside Layout or AppProvider).
 */
export function useClerkSync() {
    const { user, isLoaded, isSignedIn } = useUser()
    const upsertUser = useMutation(api.users.upsert)

    useEffect(() => {
        if (!isLoaded || !isSignedIn || !user) return

        const email = user.primaryEmailAddress?.emailAddress || ''
        const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || ''
        const imageUrl = user.imageUrl || ''

        upsertUser({
            clerkId: user.id,
            email,
            name: name || undefined,
            imageUrl: imageUrl || undefined,
        }).catch(console.error)
    }, [isLoaded, isSignedIn, user?.id]) // re-run if user changes
}
