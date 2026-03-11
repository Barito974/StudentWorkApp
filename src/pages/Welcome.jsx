import { useState } from 'react'
import { GraduationCap, ArrowRight, User, BookOpen, Calendar, ChevronLeft } from 'lucide-react'
import { savePreferences, getPreferences } from '../utils/storage'
import { YEAR_SEMESTERS, SEMESTERS, getCurrentSemester } from '../data/subjects'
import './Welcome.css'

const BUT_LIST = [
    { id: 'RT', name: 'Réseaux et Télécoms' },
    { id: 'INFO', name: 'Informatique' },
    { id: 'MMI', name: 'Métiers du Multimédia et de l\'Internet' },
    { id: 'GEII', name: 'Génie Électrique et Informatique Industrielle' },
    { id: 'GCCD', name: 'Génie Civil - Construction Durable' },
    { id: 'MT2E', name: 'Métiers de la Transition et de l\'Efficacité Énergétique' },
    { id: 'STID', name: 'Statistique et Informatique Décisionnelle' },
]

const YEARS = [
    { id: 'BUT1', name: 'BUT 1ère Année', description: '3 UEs tronc commun', disabled: false },
    { id: 'BUT2', name: 'BUT 2ème Année', description: '5 UEs + parcours CYBER', disabled: false },
    { id: 'BUT3', name: 'BUT 3ème Année', description: '5 UEs + parcours + stage long', disabled: false },
]

export default function Welcome({ onComplete }) {
    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState({
        userNumber: '',
        domain: 'RT',
        year: '',
        currentSemester: '',
    })

    const handleNext = () => {
        if (step < 4) {
            // Si on passe de l'étape 3 (année) à l'étape 4 (semestre),
            // auto-détecter le semestre en cours
            if (step === 3 && formData.year) {
                const autoSem = getCurrentSemester(formData.year)
                setFormData(prev => ({ ...prev, currentSemester: autoSem }))
            }
            setStep(step + 1)
        } else {
            const prefs = getPreferences()
            savePreferences({
                ...prefs,
                ...formData,
                onboarded: true
            })
            onComplete()
        }
    }

    const handleBack = () => {
        if (step > 1) setStep(step - 1)
    }

    const isStep1Valid = formData.userNumber.length >= 3
    const isStep2Valid = !!formData.domain
    const isStep3Valid = !!formData.year
    const isStep4Valid = !!formData.currentSemester

    // Déterminer les semestres disponibles pour l'année choisie
    const availableSemesters = formData.year ? YEAR_SEMESTERS[formData.year] || [] : []

    return (
        <div className="welcome-container">
            <div className="welcome-card card glass">
                <div className="welcome-header">
                    <div className="welcome-logo">
                        <GraduationCap size={40} className="logo-icon" />
                    </div>
                    <h1>StudentWork</h1>
                    <p>Votre nouveau compagnon d'étude premium</p>
                </div>

                <div className="welcome-steps">
                    <div className={`step-dot ${step >= 1 ? 'active' : ''}`}></div>
                    <div className={`step-dot ${step >= 2 ? 'active' : ''}`}></div>
                    <div className={`step-dot ${step >= 3 ? 'active' : ''}`}></div>
                    <div className={`step-dot ${step >= 4 ? 'active' : ''}`}></div>
                </div>

                <div className="welcome-body">
                    {step === 1 && (
                        <div className="step-content fade-in">
                            <div className="input-group">
                                <label><User size={16} /> Numéro Étudiant</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="Ex: 22104523"
                                    value={formData.userNumber}
                                    onChange={e => setFormData({ ...formData, userNumber: e.target.value })}
                                    autoFocus
                                />
                                <p className="input-hint">Utilisé pour personnaliser votre expérience.</p>
                            </div>
                            <button
                                className="btn btn-primary btn-block"
                                disabled={!isStep1Valid}
                                onClick={handleNext}
                            >
                                Commencer <ArrowRight size={18} />
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="step-content fade-in">
                            <div className="input-group">
                                <label><BookOpen size={16} /> Domaine d'étude</label>
                                <div className="option-grid">
                                    {BUT_LIST.map(but => (
                                        <div
                                            key={but.id}
                                            className={`option-card ${formData.domain === but.id ? 'active' : ''}`}
                                            onClick={() => setFormData({ ...formData, domain: but.id })}
                                        >
                                            <span className="option-id">{but.id}</span>
                                            <span className="option-name">{but.name}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="btn-row">
                                <button className="btn btn-secondary" onClick={handleBack}>
                                    <ChevronLeft size={18} /> Retour
                                </button>
                                <button
                                    className="btn btn-primary"
                                    disabled={!isStep2Valid}
                                    onClick={handleNext}
                                >
                                    Continuer <ArrowRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="step-content fade-in">
                            <div className="input-group">
                                <label><Calendar size={16} /> Année d'étude</label>
                                <div className="option-list">
                                    {YEARS.map(year => (
                                        <div
                                            key={year.id}
                                            className={`option-item ${formData.year === year.id ? 'active' : ''} ${year.disabled ? 'disabled' : ''}`}
                                            onClick={() => !year.disabled && setFormData({ ...formData, year: year.id, currentSemester: '' })}
                                        >
                                            <div className="option-radio"></div>
                                            <div className="option-info">
                                                <span className="option-label">{year.name}</span>
                                                <span className="option-desc">{year.description}</span>
                                                {year.disabled && <span className="badge">Bientôt disponible</span>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="btn-row">
                                <button className="btn btn-secondary" onClick={handleBack}>
                                    <ChevronLeft size={18} /> Retour
                                </button>
                                <button
                                    className="btn btn-primary"
                                    disabled={!isStep3Valid}
                                    onClick={handleNext}
                                >
                                    Continuer <ArrowRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="step-content fade-in">
                            <div className="input-group">
                                <label><Calendar size={16} /> Semestre en cours</label>
                                <p className="input-hint">On a détecté automatiquement votre semestre, vérifiez.</p>
                                <div className="option-list">
                                    {availableSemesters.map(semKey => {
                                        const sem = SEMESTERS[semKey]
                                        return (
                                            <div
                                                key={semKey}
                                                className={`option-item ${formData.currentSemester === semKey ? 'active' : ''}`}
                                                onClick={() => setFormData({ ...formData, currentSemester: semKey })}
                                            >
                                                <div className="option-radio"></div>
                                                <div className="option-info">
                                                    <span className="option-label">{semKey} — {sem.label}</span>
                                                    <span className="option-desc">{sem.ues.length} UE{sem.ues.length > 1 ? 's' : ''}</span>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                            <div className="btn-row">
                                <button className="btn btn-secondary" onClick={handleBack}>
                                    <ChevronLeft size={18} /> Retour
                                </button>
                                <button
                                    className="btn btn-primary"
                                    disabled={!isStep4Valid}
                                    onClick={handleNext}
                                >
                                    Terminer la configuration <ArrowRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
