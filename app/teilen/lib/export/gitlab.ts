// PLAYED: the marketplace's types only; the clickdummy talks to no GitLab.

export interface MergeRequestRef {
    iid: number
    web_url: string
    state: 'opened' | 'merged' | 'closed' | 'locked' | string
    source_branch: string
    source_project_id?: number
    /** Head of the source branch; readable in the target project too, also after the merge. */
    sha?: string
    merge_commit_sha?: string | null
    squash_commit_sha?: string | null
    title?: string
    description?: string | null
    author?: { id: number; username?: string } | null
    closed_by?: { id: number; username?: string } | null
    /** Older GitLab versions set only the deprecated `merged_by`. */
    merge_user?: { id: number; username?: string } | null
    merged_by?: { id: number; username?: string } | null
    created_at?: string
    closed_at?: string | null
    merged_at?: string | null
    updated_at?: string
    user_notes_count?: number
}

export interface MergeRequestNote {
    body: string
    /** GitLab's own note ("closed", "reopened"). */
    system?: boolean
    author?: { id: number; username?: string } | null
    created_at?: string
}
