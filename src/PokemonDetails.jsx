import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import typeColors from "./typeColors"

const allTypes = [
    "normal", "fire", "water", "electric", "grass", "ice", 
    "fighting", "poison", "ground", "flying", "psychic", "bug",
    "rock", "ghost", "dragon", "dark", "steel", "fairy"
]

const statNames = {
    hp: "HP",
    attack: "Attack",
    defense: "Defense",
    "special-attack": "Special Attack",
    "special-defense": "Special Defense",
    speed: "Speed"
}

function formatName(name) {
    return name
        .split("-")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")
}

function getEvolutionStages(chain) {
    const stages = []

    function addStage(nodes, depth = 0) {
        if (!nodes.length) return

        if (!stages[depth]) {
            stages[depth] = []
        }

        nodes.forEach(node => {
            stages[depth].push(node.species.name)
        })

        const nextStage = nodes.flatMap(node => node.evolves_to)

        if (nextStage.length > 0) {
            addStage(nextStage, depth + 1)
        }
    }

    addStage([chain])

    return stages
}

function StatBar({ stat }) {
    const percentage = Math.min((stat.base_stat / 255) * 100, 100)

    return (
        <div className="mb-4">
            <div className="mb-1 flex justify-between text-sm">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {statNames[stat.stat.name] || formatName(stat.stat.name)}
                </span>

                <span className="font-bold">
                    {stat.base_stat}
                </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700">
                <div
                    className="h-full rounded-full bg-red-600"
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    )
}

function TypeBadges({ types }) {
    return (
        <div className="flex flex-wrap gap-2">
            {types.map(type => (
                <span
                    key={type}
                    className={`rounded-full px-3 py-1 text-sm font-bold capitalize text-white ${
                        typeColors[type] || "bg-gray-500"
                    }`}
                >
                    {type}
                </span>
            ))}
        </div>
    )
}

function MatchupGroup({ title, matchups }) {
    return (
        <div>
            <h3 className="mb-3 font-bold">{title}</h3>

            {matchups.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-slate-400">
                    None
                </p>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {matchups.map(item => (
                        <span
                            key={item.name}
                            className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white ${
                                typeColors[item.name] || "bg-gray-500"
                            }`}
                        >
                            {item.name} ({item.label})
                        </span>
                    ))}
                </div>
            )}
        </div>
    )
}

function EvolutionChain({ stages }) {
    if (!stages.length) {
        return <p>No evolution data available.</p>
    }

    return (
        <div className="flex flex-wrap items-center justify-center gap-4">
            {stages.map((stage, index) => (
                <div key={index} className="flex items-center gap-4">
                    {index > 0 && (
                        <span className="text-2xl font-bold text-gray-400">
                            →
                        </span>
                    )}

                    <div className="flex flex-wrap justify-center gap-3">
                        {stage.map(pokemon => (
                            <Link
                                key={pokemon.id}
                                to={`/pokemon/${pokemon.id}`}
                                className="flex w-24 flex-col items-center rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-slate-700"
                            >
                                <img
                                    src={pokemon.sprites.other["official-artwork"].front_default || pokemon.sprites.front_default}
                                    alt={pokemon.name}
                                    className="h-20 w-20 object-contain"
                                />

                                <span className="text-center text-sm font-semibold capitalize">
                                    {pokemon.name}
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}

export default function PokemonDetails() {
    const { id } = useParams()

    const [pokemon, setPokemon] = useState(null)
    const [species, setSpecies] = useState(null)
    const [matchups, setMatchups] = useState({
        weak: [],
        resistant: [],
        immune: []
    })
    const [evolutionStages, setEvolutionStages] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        const controller = new AbortController()

        async function fetchDetails() {
            try {
                setLoading(true)
                setError("")

                const options = { signal: controller.signal }

                const pokemonResponse = await fetch(
                    `https://pokeapi.co/api/v2/pokemon/${id}`,
                    options
                )

                if (!pokemonResponse.ok) {
                    throw new Error("Pokémon not found")
                }

                const pokemonData = await pokemonResponse.json()
                setPokemon(pokemonData)

                const speciesResponse = await fetch(
                    pokemonData.species.url,
                    options
                )

                if (!speciesResponse.ok) {
                    throw new Error("Species information unavailable")
                }

                const speciesData = await speciesResponse.json()
                setSpecies(speciesData)

                const description = speciesData.flavor_text_entries.find(
                    entry => entry.language.name === "en"
                )

                const typeResponses = await Promise.all(
                    pokemonData.types.map(type =>
                        fetch(type.type.url, options)
                    )
                )

                if (typeResponses.some(response => !response.ok)) {
                    throw new Error("Unable to load type matchups")
                }

                const typeData = await Promise.all(
                    typeResponses.map(response => response.json())
                )

                const multipliers = {}

                allTypes.forEach(type => {
                    multipliers[type] = 1
                })

                typeData.forEach(data => {
                    data.damage_relations.double_damage_from.forEach(item => {
                        multipliers[item.name] *= 2
                    })

                    data.damage_relations.half_damage_from.forEach(item => {
                        multipliers[item.name] *= 0.5
                    })

                    data.damage_relations.no_damage_from.forEach(item => {
                        multipliers[item.name] = 0
                    })
                })

                setMatchups({
                    weak: allTypes
                        .filter(type => multipliers[type] > 1)
                        .map(name => ({
                            name,
                            label: `${multipliers[name]}x`
                        })),

                    resistant: allTypes
                        .filter(type => multipliers[type] > 0 && multipliers[type] < 1)
                        .map(name => ({
                            name,
                            label: `${multipliers[name]}x`
                        })),

                    immune: allTypes
                        .filter(type => multipliers[type] === 0)
                        .map(name => ({
                            name,
                            label: "0x"
                        }))
                })

                const evolutionResponse = await fetch(
                    speciesData.evolution_chain.url,
                    options
                )

                if (!evolutionResponse.ok) {
                    throw new Error("Unable to load evolution chain")
                }

                const evolutionData = await evolutionResponse.json()
                const names = getEvolutionStages(evolutionData.chain)

                const stages = await Promise.all(
                    names.map(async stage =>
                        Promise.all(
                            stage.map(async name => {
                                const response = await fetch(
                                    `https://pokeapi.co/api/v2/pokemon/${name}`,
                                    options
                                )

                                if (!response.ok) return null

                                return response.json()
                            })
                        )
                    )
                )

                setEvolutionStages(
                    stages.map(stage => stage.filter(Boolean))
                )

            } catch (error) {
                if (error.name !== "AbortError") {
                    setError(error.message || "Unable to load Pokémon details.")
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        fetchDetails()

        return () => controller.abort()
    }, [id])

    if (loading) {
        return <p className="py-16 text-center">Loading Pokémon details...</p>
    }

    if (error || !pokemon || !species) {
        return (
            <div className="py-16 text-center">
                <h1 className="text-2xl font-bold">Pokémon not found</h1>
                <p className="mt-2 text-gray-600 dark:text-slate-400">
                    {error}
                </p>
                <Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:underline dark:text-red-400">
                    ← Back to Field Guide
                </Link>
            </div>
        )
    }

    const bst = pokemon.stats.reduce(
        (total, stat) => total + stat.base_stat,
        0
    )

    const artwork = pokemon.sprites.other["official-artwork"].front_default
    const description = species.flavor_text_entries.find(
        entry => entry.language.name === "en"
    )

    const trainingFacts = [
        ["Egg Groups", species.egg_groups.map(group => formatName(group.name)).join(", ") || "Unknown"],
        ["Growth Rate", formatName(species.growth_rate.name)],
        ["Capture Rate", species.capture_rate],
        ["Base Happiness", species.base_happiness ?? "Unknown"]
    ]

    return (
        <section className="py-6">

            <Link
                to="/"
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-stone-700 underline-offset-4 hover:text-red-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:text-slate-200 dark:hover:text-red-400"
            >
                ← Back to Field Guide
            </Link>

            <div className="grid gap-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-[#101e36] md:grid-cols-2">

                <div className="flex flex-col items-center justify-center">
                    <p className="text-lg font-bold text-gray-500 dark:text-slate-400">
                        #{String(pokemon.id).padStart(3, "0")}
                    </p>

                    <img
                        src={artwork}
                        alt={pokemon.name}
                        className="h-72 w-72 object-contain"
                    />

                    <h1 className="text-3xl font-black capitalize">
                        {pokemon.name}
                    </h1>

                    <div className="mt-4">
                        <TypeBadges types={pokemon.types.map(item => item.type.name)} />
                    </div>
                </div>

                <div className="flex flex-col justify-center">
                    <h2 className="mb-3 text-xl font-bold">
                        Pokédex Description
                    </h2>

                    <p className="leading-relaxed text-gray-600 dark:text-slate-300">
                        {description
                            ? description.flavor_text.replace(/[\n\f]/g, " ")
                            : "No description available."}
                    </p>

                    <div className="mt-6 grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-slate-400">Height</p>
                            <p className="font-bold">{pokemon.height / 10} m</p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500 dark:text-slate-400">Weight</p>
                            <p className="font-bold">{pokemon.weight / 10} kg</p>
                        </div>

                        <div className="col-span-2">
                            <p className="text-sm text-gray-500 dark:text-slate-400">Abilities</p>
                            <p className="font-bold capitalize">
                                {pokemon.abilities
                                    .map(item => formatName(item.ability.name))
                                    .join(", ")}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-gray-500 dark:text-slate-400">Habitat</p>
                            <p className="font-bold capitalize">
                                {species.habitat
                                    ? formatName(species.habitat.name)
                                    : "Unknown"}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-[#101e36]">
                <div className="mb-5 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Base Stats</h2>
                    <p className="font-bold">BST: {bst}</p>
                </div>

                {pokemon.stats.map(stat => (
                    <StatBar key={stat.stat.name} stat={stat} />
                ))}
            </div>

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-[#101e36]">
                <h2 className="mb-5 text-xl font-bold">
                    Defensive Type Matchups
                </h2>

                <div className="grid gap-6 md:grid-cols-3">
                    <MatchupGroup title="Weak to" matchups={matchups.weak} />
                    <MatchupGroup title="Resistant to" matchups={matchups.resistant} />
                    <MatchupGroup title="Immune to" matchups={matchups.immune} />
                </div>
            </div>

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-[#101e36]">
                <h2 className="mb-5 text-xl font-bold">Evolution Chain</h2>
                <EvolutionChain stages={evolutionStages} />
            </div>

            <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-[#101e36]">
                <h2 className="mb-5 text-xl font-bold">Training & Breeding</h2>

                <div className="grid gap-5 sm:grid-cols-2">
                    {trainingFacts.map(([label, value]) => (
                        <div key={label}>
                            <p className="text-sm text-gray-500 dark:text-slate-400">
                                {label}
                            </p>
                            <p className="font-bold">{value}</p>
                        </div>
                    ))}
                </div>
            </div>

        </section>
    )
}