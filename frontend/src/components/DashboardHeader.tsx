import { User } from 'lucide-react'

export default function DashboardHeader() {
  return (
    <header className="bg-gradient-to-r from-lime-500 to-lime-600 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Medical Transcriptions</h1>
              <p className="text-lime-100 text-sm">Patient Management System</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

