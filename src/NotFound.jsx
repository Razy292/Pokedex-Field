import { Link } from "react-router"

export default function NotFound() {
    return (
        <div className="py-20 text-center">
            <h1 className="text-4xl font-bold">
                404 - Page Not Found
            </h1>

            <p className="mt-3">
                The page you're looking for doesn't exist.
            </p>

            <Link
                to="/"
                className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700 underline-offset-4 hover:text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:text-slate-200 dark:hover:text-red-400"
            >
                <span aria-hidden="true">←</span> Back to Field Guide
            </Link>
        </div>
    )
}