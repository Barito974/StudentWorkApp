import { useState, useEffect, useRef } from 'react'
import { Upload, Download, Trash2, HardDrive, Info, RefreshCw } from 'lucide-react'
import { parseICSFile } from '../utils/icsParser'
import {
    getPreferences, savePreferences, getImportMeta,
    saveEvents, getEvents, exportAllData, importAllData, clearAllData, getStorageSize,
} from '../utils/storage'
import { extractGroups } from '../utils/icsParser'
import { useToast } from '../components/Toast'
import './Settings.css'

export default function Settings() {
    const [prefs, setPrefs] = useState(getPreferences())
    const [importMeta, setImportMeta] = useState(getImportMeta())
    const [storageSize, setStorageSize] = useState(getStorageSize())
    const [showClear, setShowClear] = useState(false)
    const [groups, setGroups] = useState([])
    const fileInputRef = useRef(null)
    const jsonInputRef = useRef(null)
    const addToast = useToast()

    useEffect(() => {
        const evts = getEvents()
        setGroups(extractGroups(evts))
    }, [])

    const updatePref = (key, value) => {
        const updated = { ...prefs, [key]: value }
        setPrefs(updated)
        savePreferences(updated)
    }

    const handleImport = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            const text = await file.text()
            const parsed = parseICSFile(text)
            saveEvents(parsed)
            setImportMeta({ count: parsed.length, importedAt: new Date().toISOString() })
            setGroups(extractGroups(parsed))
            setStorageSize(getStorageSize())
            addToast(`${parsed.length} événements importés !`, 'success')
        } catch (err) {
            addToast('Erreur lors de l\'import', 'error')
        }
        e.target.value = ''
    }

    const handleExportJSON = () => {
        const data = exportAllData()
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `studentwork-backup-${new Date().toISOString().split('T')[0]}.json`
        a.click()
        URL.revokeObjectURL(url)
        addToast('Données exportées !', 'success')
    }

    const handleImportJSON = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            const text = await file.text()
            const data = JSON.parse(text)
            importAllData(data)
            setPrefs(getPreferences())
            setImportMeta(getImportMeta())
            setStorageSize(getStorageSize())
            addToast('Données importées !', 'success')
        } catch (err) {
            addToast('Fichier JSON invalide', 'error')
        }
        e.target.value = ''
    }

    const handleClear = () => {
        clearAllData()
        setPrefs(getPreferences())
        setImportMeta(null)
        setStorageSize(0)
        setShowClear(false)
        addToast('Toutes les données ont été supprimées', 'info')
    }

    const formatBytes = (bytes) => {
        if (bytes < 1024) return `${bytes} octets`
        return `${(bytes / 1024).toFixed(1)} Ko`
    }

    return (
        <div className="settings-page fade-in">
            <div className="page-header">
                <h1 className="page-title">Paramètres</h1>
            </div>

            {/* Profile */}
            <section className="settings-section card">
                <h3 className="settings-title">👤 Profil</h3>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Numéro Étudiant</h4>
                        <p>Définit votre identifiant unique</p>
                    </div>
                    <input
                        type="text"
                        className="input"
                        style={{ width: '200px' }}
                        value={prefs.userNumber || ''}
                        onChange={e => updatePref('userNumber', e.target.value)}
                    />
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Domaine d'étude</h4>
                        <p>Votre BUT actuel</p>
                    </div>
                    <select
                        className="select"
                        value={prefs.domain || 'RT'}
                        onChange={e => updatePref('domain', e.target.value)}
                    >
                        <option value="RT">BUT RT</option>
                        <option value="INFO">BUT Informatique</option>
                        <option value="MMI">BUT MMI</option>
                        <option value="GEII">BUT GEII</option>
                        <option value="GCCD">BUT GCCD</option>
                        <option value="MT2E">BUT MT2E</option>
                        <option value="STID">BUT STID</option>
                    </select>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Régime d'étude</h4>
                        <p>Initial (FI) ou Alternance (FA)</p>
                    </div>
                    <div className="segmented-control">
                        <button
                            className={`segment ${prefs.studyMode === 'FI' ? 'active' : ''}`}
                            onClick={() => updatePref('studyMode', 'FI')}
                        >FI</button>
                        <button
                            className={`segment ${prefs.studyMode === 'FA' ? 'active' : ''}`}
                            onClick={() => updatePref('studyMode', 'FA')}
                        >FA</button>
                    </div>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Année</h4>
                        <p>Votre niveau d'étude</p>
                    </div>
                    <select
                        className="select"
                        value={prefs.year || 'BUT2'}
                        onChange={e => updatePref('year', e.target.value)}
                    >
                        <option value="BUT1" disabled>BUT 1</option>
                        <option value="BUT2">BUT 2</option>
                        <option value="BUT3" disabled>BUT 3</option>
                    </select>
                </div>
            </section>

            {/* Calendar */}
            <section className="settings-section card">
                <h3 className="settings-title">📅 Calendrier</h3>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Importer un emploi du temps</h4>
                        <p>Fichier .ics exporté depuis ADE</p>
                    </div>
                    <input ref={fileInputRef} type="file" accept=".ics" onChange={handleImport} style={{ display: 'none' }} />
                    <button className="btn btn-primary btn-sm" onClick={() => fileInputRef.current?.click()}>
                        <Upload size={14} /> Importer
                    </button>
                </div>

                {importMeta && (
                    <div className="import-status">
                        <Info size={14} />
                        <span>{importMeta.count} événements importés le {new Date(importMeta.importedAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                )}

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Groupe de TP / TD</h4>
                        <p>Filtrer les événements par groupe (Hierarchy: TP {'->'} TD {'->'} BUT)</p>
                    </div>
                    {groups.length > 0 ? (
                        <select className="select" value={prefs.groupFilter || ''} onChange={e => updatePref('groupFilter', e.target.value)}>
                            <option value="">Tous les groupes</option>
                            {groups.map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                    ) : (
                        <p className="text-muted">Importez d'abord un emploi du temps</p>
                    )}
                </div>
            </section>

            {/* Data */}
            <section className="settings-section card">
                <h3 className="settings-title">💾 Données</h3>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Exporter les données</h4>
                        <p>Télécharger une sauvegarde JSON complète</p>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={handleExportJSON}>
                        <Download size={14} /> Exporter
                    </button>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Importer des données</h4>
                        <p>Restaurer depuis un fichier JSON</p>
                    </div>
                    <input ref={jsonInputRef} type="file" accept=".json" onChange={handleImportJSON} style={{ display: 'none' }} />
                    <button className="btn btn-secondary btn-sm" onClick={() => jsonInputRef.current?.click()}>
                        <Upload size={14} /> Importer
                    </button>
                </div>

                <div className="setting-row">
                    <div className="setting-info">
                        <h4>Espace utilisé</h4>
                        <p>{formatBytes(storageSize)} dans le stockage local</p>
                    </div>
                    <HardDrive size={18} style={{ color: 'var(--text-muted)' }} />
                </div>

                <div className="setting-row setting-danger">
                    <div className="setting-info">
                        <h4>Supprimer toutes les données</h4>
                        <p>Cette action est irréversible</p>
                    </div>
                    <button className="btn btn-sm" style={{ color: 'var(--domain-language)', border: '1px solid rgba(239,68,68,0.3)' }}
                        onClick={() => setShowClear(true)}>
                        <Trash2 size={14} /> Supprimer
                    </button>
                </div>
            </section>

            {/* About */}
            <section className="settings-section card">
                <h3 className="settings-title">ℹ️ À Propos</h3>
                <p className="about-text">
                    <strong>StudentWork</strong> v1.0<br />
                    Conçu avec ❤️ pour les étudiants BUT RT
                </p>
            </section>

            {/* Clear Confirmation */}
            {showClear && (
                <div className="modal-backdrop" onClick={() => setShowClear(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">⚠️ Confirmer la suppression</h3>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
                            Êtes-vous sûr ? Toutes vos notes, tâches, grades et préférences seront définitivement supprimées. Cette action est irréversible.
                        </p>
                        <div className="modal-actions">
                            <button className="btn btn-secondary" onClick={() => setShowClear(false)}>Annuler</button>
                            <button className="btn" style={{ background: 'var(--domain-language)', color: 'white' }} onClick={handleClear}>
                                Supprimer tout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
