import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router'
import Header from './Header'
import NotFound from './NotFound'
import FieldGuide from './FieldGuide'
import PokemonDetails from './PokemonDetails'
import useTeam from './useTeam'
import TeamBuilder from './TeamBuilder'
import Compare from './Compare'
import Quiz from './Quiz'

const maxTeamSize = 6

export default function App() {
  const location = useLocation()

  const {
    team,
    addPokemon,
    removePokemon,
    clearTeam
  } = useTeam()

  useEffect(() => {
    const titles = {
      "/": "Kanto Pokédex",
      "/team": "Team Builder",
      "/compare": "Compare Pokémon",
      "/quiz": "Pokémon Quiz"
    }

    if (location.pathname.startsWith("/pokemon/")) {
      document.title = "Pokémon Details - Kanto Pokédex"
    } else {
      document.title = titles[location.pathname] || "Page Not Found - Kanto Pokédex"
    }
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-[#f5f0e6] text-gray-900 dark:bg-[#0b1528] dark:text-white">
      <Header teamCount={team.length} />

      <main className="mx-auto max-w-6xl p-4">
        <Routes>
          <Route
            path="/"
            element={
              <FieldGuide
                team={team}
                addPokemon={addPokemon}
                removePokemon={removePokemon}
                maxTeamSize={maxTeamSize}
              />
            }
          />

          <Route
            path="/team"
            element={
              <TeamBuilder
                team={team}
                removePokemon={removePokemon}
                clearTeam={clearTeam}
              />
            }
          />

          <Route 
            path="/compare" 
            element={
              <Compare 
              team={team} 
              />
            } 
          />
                    
          <Route 
            path="/quiz" 
            element={<Quiz />} />

          <Route path="/pokemon/:id" element={<PokemonDetails />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  )
}
