export default function PokemonSkeleton({ view }) {
    return (
        <div className={`animate-pulse rounded-xl border border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36] ${
            view === "list" ? "flex items-center gap-4" : ""
        }`}>
            <div className="w-full">
                <div className="h-4 w-12 rounded bg-gray-200 dark:bg-slate-700" />
                <div className="mx-auto mt-4 h-40 w-40 rounded-full bg-gray-200 dark:bg-slate-700" />
            </div>

            <div className="w-full space-y-4">
                <div className="mx-auto h-6 w-32 rounded bg-gray-200 dark:bg-slate-700" />
                <div className="mx-auto h-6 w-24 rounded bg-gray-200 dark:bg-slate-700" />
                <div className="mx-auto h-4 w-20 rounded bg-gray-200 dark:bg-slate-700" />
                <div className="mx-auto h-10 w-32 rounded bg-gray-200 dark:bg-slate-700" />
            </div>
        </div>
    )
}