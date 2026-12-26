export default function EmptyState() {
    return (
        <div className="py-16 text-center">
            <h2 className="text-2xl font-bold">
                No Pokémon found
            </h2>

            <p className="mt-2 text-gray-600 dark:text-slate-400">
                Try changing your search or filters.
            </p>
        </div>
    )
}