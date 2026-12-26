import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router"
import PokemonCard from "./PokemonCard"
import PokemonSkeleton from "./PokemonSkeleton"
import EmptyState from "./EmptyState"

const pokemonPerPage = 12

const pokemonTypes = [
    "normal", "fire", "water", "electric", "grass",
    "ice", "fighting", "poison", "ground", "flying",
    "psychic", "bug", "rock", "ghost", "dragon",
    "dark", "steel", "fairy"
]

export default function FieldGuide({
    team,
    addPokemon,
    removePokemon,
    maxTeamSize
}) {
    const secondaryButtonClass =
        "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-40";
    const primaryButtonClass =
        "rounded-lg border border-red-600 bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700";



    const [searchParams, setSearchParams] = useSearchParams()

    const search = searchParams.get("search") || ""
    const type = searchParams.get("type") || ""
    const sort = searchParams.get("sort") || "number"
    const page = Math.max(1, Number(searchParams.get("page")) || 1)
    const view = searchParams.get("view") === "list" ? "list" : "grid"

    const [catalog, setCatalog] = useState([])
    const [typeNames, setTypeNames] = useState(null)
    const [pokemon, setPokemon] = useState([])
    const [loadingCatalog, setLoadingCatalog] = useState(true)
    const [loadingType, setLoadingType] = useState(false)
    const [loadingDetails, setLoadingDetails] = useState(false)
    const [error, setError] = useState("")

    function updateParams(key, value) {
        const nextParams = new URLSearchParams(searchParams)

        if (value === "" || value === "number" || value === "grid" || value === "1") {
            nextParams.delete(key)
        } else {
            nextParams.set(key, value)
        }

        setSearchParams(nextParams)
    }

    useEffect(() => {
        const controller = new AbortController()

        async function fetchCatalog() {
            try {
                setLoadingCatalog(true)
                setError("")

                const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=2000")

                if (!response.ok) {
                    throw new Error("Failed to fetch Pokémon list")
                }

                const data = await response.json()

                const results = data.results.map(item => {
                    const id = Number(item.url.split("/").filter(Boolean).pop())

                    return {
                        id,
                        name: item.name,
                        url: item.url
                    }
                })

                setCatalog(results)
            } catch (error) {
                if (error.name !== "AbortError") {
                    setError("Unable to load Pokémon. Please try again.")
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingCatalog(false)
                }
            }
        }

        fetchCatalog()

        return () => controller.abort()
    }, [])

    useEffect(() => {
        const controller = new AbortController()

        async function fetchType() {
            if (!type) {
                setTypeNames(null)
                setLoadingType(false)
                return
            }

            try {
                setLoadingType(true)
                setTypeNames(null)

                const response = await fetch(
                    `https://pokeapi.co/api/v2/type/${type}`,
                    { signal: controller.signal }
                )

                if (!response.ok) {
                    throw new Error("Failed to fetch Pokémon type")
                }

                const data = await response.json()

                setTypeNames(
                    new Set(data.pokemon.map(item => item.pokemon.name))
                )
            } catch (error) {
                if (error.name !== "AbortError") {
                    setError("Unable to load Pokémon type. Please try again.")
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingType(false)
                }
            }
        }

        fetchType()

        return () => controller.abort()
    }, [type])

    const filteredPokemon = useMemo(() => {
        let results = [...catalog]

        if (search) {
            const query = search.trim().toLowerCase()

            results = results.filter(item =>
                item.name.includes(query) ||
                String(item.id).includes(query)
            )
        }

        if (type && typeNames) {
            results = results.filter(item =>
                typeNames.has(item.name)
            )
        }

        if (sort === "name") {
            results.sort((a, b) => a.name.localeCompare(b.name))
        } else {
            results.sort((a, b) => a.id - b.id)
        }

        return results
    }, [catalog, search, type, typeNames, sort])

    const totalResults = filteredPokemon.length
    const totalPages = Math.ceil(totalResults / pokemonPerPage)
    const safePage = totalPages > 0 ? Math.min(page, totalPages) : 1

    const visibleEntries = useMemo(() => {
        const start = (safePage - 1) * pokemonPerPage

        return filteredPokemon.slice(start, start + pokemonPerPage)
    }, [filteredPokemon, safePage])

    useEffect(() => {
        if (totalPages > 0 && page > totalPages) {
            updateParams("page", String(totalPages))
        }
    }, [page, totalPages])

    useEffect(() => {
        const controller = new AbortController()

        async function fetchDetails() {
            if (loadingCatalog || loadingType) return

            if (visibleEntries.length === 0) {
                setPokemon([])
                setLoadingDetails(false)
                return
            }

            try {
                setLoadingDetails(true)

                const details = await Promise.all(
                    visibleEntries.map(async item => {
                        const response = await fetch(item.url, {
                            signal: controller.signal
                        })

                        if (!response.ok) {
                            throw new Error("Failed to fetch Pokémon details")
                        }

                        return response.json()
                    })
                )

                setPokemon(details)
            } catch (error) {
                if (error.name !== "AbortError") {
                    setError("Unable to load Pokémon details. Please try again.")
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingDetails(false)
                }
            }
        }

        fetchDetails()

        return () => controller.abort()
    }, [visibleEntries, loadingCatalog, loadingType])

    const isLoading = loadingCatalog || loadingType || loadingDetails

    return (
        <section className="py-6">

            <h1 className="mb-6 text-3xl font-bold">
                Kanto Pokédex
            </h1>

            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                <input
                    type="search"
                    value={search}
                    onChange={event => {
                        const nextParams = new URLSearchParams(searchParams)

                        if (event.target.value) {
                            nextParams.set("search", event.target.value)
                        } else {
                            nextParams.delete("search")
                        }

                        nextParams.delete("page")
                        setSearchParams(nextParams)
                    }}
                    placeholder="Search name or Pokédex number..."
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 dark:border-slate-600 dark:bg-[#101e36] dark:text-white"
                />

                <select
                    value={type}
                    onChange={event => {
                        const nextParams = new URLSearchParams(searchParams)

                        if (event.target.value) {
                            nextParams.set("type", event.target.value)
                        } else {
                            nextParams.delete("type")
                        }

                        nextParams.delete("page")
                        setSearchParams(nextParams)
                    }}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 dark:border-slate-600 dark:bg-[#101e36]"
                >
                    <option value="">All Types</option>

                    {pokemonTypes.map(item => (
                        <option key={item} value={item}>
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                        </option>
                    ))}
                </select>

                <select
                    value={sort}
                    onChange={event => {
                        const nextParams = new URLSearchParams(searchParams)

                        if (event.target.value === "number") {
                            nextParams.delete("sort")
                        } else {
                            nextParams.set("sort", event.target.value)
                        }

                        nextParams.delete("page")
                        setSearchParams(nextParams)
                    }}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 dark:border-slate-600 dark:bg-[#101e36]"
                >
                    <option value="number">Pokédex Number</option>
                    <option value="name">Name</option>
                </select>

            </div>

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <p className="text-sm font-semibold text-gray-600 dark:text-slate-300">
                    {isLoading ? "Loading results..." : `${totalResults} Pokémon found`}
                </p>

                <div className="flex gap-2">
                    <button
                        onClick={() => updateParams("view", "grid")}
                        aria-pressed={view === "grid"}
                        className={view === "grid"
                                ? primaryButtonClass
                                : secondaryButtonClass}
                    >
                        Grid
                    </button>

                    <button
                        onClick={() => updateParams("view", "list")}
                        aria-pressed={view === "list"}
                        className={view === "list"
                                ? primaryButtonClass
                                : secondaryButtonClass}
                    >
                        List
                    </button>
                </div>

            </div>

            {error && (
                <p className="mb-4 text-red-600">{error}</p>
            )}

            {!error && isLoading && (
                <div className={
                    view === "grid"
                        ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                        : "flex flex-col gap-4"
                }>
                    {Array.from({ length: pokemonPerPage }).map((_, index) => (
                        <PokemonSkeleton key={index} view={view} />
                    ))}
                </div>
            )}

            {!error && !isLoading && totalResults === 0 && (
                <EmptyState />
            )}

            {!error && !isLoading && totalResults > 0 && (
                <>
                    <div className={
                        view === "grid"
                            ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                            : "flex flex-col gap-4"
                    }>
                        {pokemon.map(item => (
                            <PokemonCard
                                key={item.id}
                                pokemon={item}
                                team={team}
                                addPokemon={addPokemon}
                                removePokemon={removePokemon}
                                maxTeamSize={maxTeamSize}
                                view={view}
                            />
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="mt-8 flex items-center justify-center gap-6">

                            <button
                                onClick={() => updateParams("page", String(safePage - 1))}
                                disabled={safePage === 1}
                                className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700 underline-offset-4 hover:text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-40 dark:text-slate-200 dark:hover:text-red-400"
                            >
                                Previous
                            </button>

                            <span className="text-sm font-semibold">
                                Page {safePage} of {totalPages}
                            </span>

                            <button
                                onClick={() => updateParams("page", String(safePage + 1))}
                                disabled={safePage === totalPages}
                                className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700 underline-offset-4 hover:text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-40 dark:text-slate-200 dark:hover:text-red-400"
                            >
                                Next
                            </button>

                        </div>
                    )}
                </>
            )}

        </section>
    )
}