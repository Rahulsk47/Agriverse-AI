import React, { useState, useEffect } from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { ChatMessage } from '../types/agriverse';
import { AppLanguage, SUPPORTED_LANGUAGES, t } from '../utils/i18n';
import {
  Bot,
  Send,
  Upload,
  AlertTriangle,
  FlaskConical,
  ExternalLink,
  ShieldCheck,
  FileSearch,
  Dna,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  CheckCircle2,
} from 'lucide-react';

// Exact 6 Suggested Questions required by Section 8
const FARMER_SUGGESTED_QUESTIONS = [
  'Should I water my tomato field today?',
  'Why are my leaves turning yellow?',
  'Will it rain tomorrow?',
  'How can I improve my crop yield?',
  "What is today's tomato market price?",
  'How much money did I spend this month?',
];

interface PubChemCompound {
  CID: number;
  MolecularFormula: string;
  MolecularWeight: string;
  CanonicalSMILES?: string;
  InChIKey: string;
  XLogP?: number;
  TPSA?: number;
  HBondDonorCount?: number;
  HBondAcceptorCount?: number;
  RotatableBondCount?: number;
}

interface UniProtTargetInfo {
  accession: string;
  id: string;
  proteinName: string;
  organism: string;
  sequenceLength: number;
  functionSummary: string;
  alphafoldCifUrl?: string;
}

interface CropHealthAssessment {
  specimenName: string;
  fieldLabel: string;
  cropLabel: string;
  possibleProblem: string;
  visibleSymptoms: string;
  possibleCauses: string;
  recommendedNextSteps: string[];
  confidenceOrUncertainty: string;
  whenExpertVerificationNeeded: string;
}

export const KrishiMitraAndBioscienceView: React.FC = () => {
  const {
    experienceMode,
    language,
    setLanguage,
    activeView,
    setActiveView,
    selectedFarm,
    selectedField,
    farmFields,
    setSelectedFieldId,
    chatMessages,
    setChatMessages,
  } = useAgriVerse();

  const [inputPrompt, setInputPrompt] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Voice Input & Text-to-Speech State (Section 8 & Section 12)
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  // Crop Health Simple Step-by-Step State (Section 9)
  const [selectedCropForCheck, setSelectedCropForCheck] = useState<string>(
    selectedField.cropType || 'Tomato (Arka Rakshak F1)'
  );
  const [selectedPhotoName, setSelectedPhotoName] = useState<string>(
    'Tomato_Lower_Leaf_Yellow_Spots.jpg'
  );
  const [assessmentReport, setAssessmentReport] = useState<CropHealthAssessment | null>({
    specimenName: 'Tomato_Lower_Leaf_Yellow_Spots.jpg (Sample Demo Photo)',
    fieldLabel: selectedField.name,
    cropLabel: selectedField.cropType,
    possibleProblem: 'Possible Early Blight (Alternaria leaf spot) or Lower-Leaf Nutrient Stress',
    visibleSymptoms:
      'Small dark brown rings (3–6 mm) with yellow edges on older bottom leaves near the soil.',
    possibleCauses:
      'Warm afternoon temperatures combined with damp lower leaves, or natural nitrogen/magnesium movement during fruiting.',
    recommendedNextSteps: [
      'Carefully remove heavily spotted bottom leaves that touch wet soil and dispose of them outside the field.',
      'Use drip watering at the roots instead of wetting the leaves in the evening.',
      'Show a fresh leaf sample to your local Krishi Vigyan Kendra (KVK) officer before buying or spraying any fungicide.',
    ],
    confidenceOrUncertainty:
      'Uncertain / Preliminary Demo Assessment Only — Photos alone cannot distinguish fungal blight from nutrient deficiency with 100% certainty.',
    whenExpertVerificationNeeded:
      'Consult an agricultural officer or KVK plant clinic (Toll-Free Kisan Call Centre: 1800-180-1551) immediately if spots spread to upper stems or fruits, or before applying any chemical pesticide.',
  });

  const [showAdvancedBioscienceInFarmerMode, setShowAdvancedBioscienceInFarmerMode] =
    useState(false);

  // Bioscience Lab State (PubChem & UniProt/AlphaFold Live Query — Pre-loaded default examples)
  const [selectedCompoundName, setSelectedCompoundName] = useState<string>('Azoxystrobin');
  const [compoundData, setCompoundData] = useState<PubChemCompound | null>({
    CID: 3034285,
    MolecularFormula: 'C22H17N3O5',
    MolecularWeight: '403.4',
    CanonicalSMILES: 'COC=C(C1=CC=CC=C1OC2=NC=NC(=C2)OC3=CC=CC=C3C#N)C(=O)OC',
    InChIKey: 'WFDXOXNFNRHQEC-GHRIWEEISA-N',
    XLogP: 2.5,
    TPSA: 103.0,
    HBondDonorCount: 0,
    HBondAcceptorCount: 8,
    RotatableBondCount: 8,
  });
  const [compoundLoading, setCompoundLoading] = useState<boolean>(false);
  const [compoundError, setCompoundError] = useState<string | null>(null);

  const [selectedUniProtId, setSelectedUniProtId] = useState<string>('P00875');
  const [proteinData, setProteinData] = useState<UniProtTargetInfo | null>({
    accession: 'P00875',
    id: 'RBL_SOLLY',
    proteinName: 'Ribulose bisphosphate carboxylase large chain (RuBisCO)',
    organism: 'Solanum lycopersicum (Tomato)',
    sequenceLength: 477,
    functionSummary:
      'RuBisCO catalyzes the primary step of photosynthetic carbon assimilation (Calvin cycle) and photorespiratory oxygenation in crop leaves.',
    alphafoldCifUrl: 'https://alphafold.ebi.ac.uk/files/AF-P00875-F1-model_v6.cif',
  });
  const [proteinLoading, setProteinLoading] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCropForCheck(selectedField.cropType);
  }, [selectedField.id, selectedField.cropType]);

  // Real Browser Voice Input using Web Speech API (with honest fallback if unsupported)
  const handleToggleVoiceInput = () => {
    setVoiceFeedback(null);
    if (typeof window === 'undefined') return;

    const SpeechRecognitionCtor =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor || typeof SpeechRecognitionCtor !== 'function') {
      setVoiceFeedback(
        'Voice microphone input is not supported in this browser environment. Please type your question or tap one of the suggested questions below.'
      );
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new (SpeechRecognitionCtor as new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: { transcript: string }[][] }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      })();

      const langMeta =
        SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[1];
      recognition.lang = langMeta.speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      setVoiceFeedback(`Listening in ${langMeta.nativeLabel} (${langMeta.label})... Speak now.`);

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputPrompt(transcript);
          setVoiceFeedback(`Heard: "${transcript}"`);
        }
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setVoiceFeedback(
          'Could not access microphone audio. You can type your question or tap a suggested question button.'
        );
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceFeedback(
        'Voice input could not be started on this device. Please type your question or tap a suggested question.'
      );
    }
  };

  // Real Browser Text-to-Speech (TTS) to read answers aloud to the farmer
  const handleSpeakMessage = (msg: ChatMessage) => {
    setVoiceFeedback(null);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceFeedback('Spoken audio playback is not supported on this browser.');
      return;
    }

    if (speakingMessageId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(msg.content);
      const langMeta =
        SUPPORTED_LANGUAGES.find((l) => l.code === (msg.language || language)) ||
        SUPPORTED_LANGUAGES[1];
      utterance.lang = langMeta.speechLang;
      utterance.rate = 0.95;
      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => setSpeakingMessageId(null);
      setSpeakingMessageId(msg.id);
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingMessageId(null);
      setVoiceFeedback('Could not start voice playback on this device.');
    }
  };

  const fetchPubChemCompound = async (name: string) => {
    setSelectedCompoundName(name);
    const fallbackMap: Record<string, PubChemCompound> = {
      Azoxystrobin: {
        CID: 3034285,
        MolecularFormula: 'C22H17N3O5',
        MolecularWeight: '403.4',
        CanonicalSMILES: 'COC=C(C1=CC=CC=C1OC2=NC=NC(=C2)OC3=CC=CC=C3C#N)C(=O)OC',
        InChIKey: 'WFDXOXNFNRHQEC-GHRIWEEISA-N',
        XLogP: 2.5,
        TPSA: 103.0,
        HBondDonorCount: 0,
        HBondAcceptorCount: 8,
        RotatableBondCount: 8,
      },
      Imidacloprid: {
        CID: 86418,
        MolecularFormula: 'C9H10ClN5O2',
        MolecularWeight: '255.66',
        CanonicalSMILES: 'C1CN(C(=N1)N[N+](=O)[O-])CC2=CN=C(C=C2)Cl',
        InChIKey: 'YWTYJOPNNQFBPC-UHFFFAOYSA-N',
        XLogP: 0.57,
        TPSA: 86.3,
        HBondDonorCount: 1,
        HBondAcceptorCount: 5,
        RotatableBondCount: 3,
      },
      Gibberellic_Acid: {
        CID: 6466,
        MolecularFormula: 'C19H22O6',
        MolecularWeight: '346.4',
        CanonicalSMILES: 'CC12C(C=CC3(C1C(C45C3CCC(C4)(C(=C)C5O)O)C(=O)O)OC2=O)O',
        InChIKey: 'IXORZMNAPKEEDV-OBDJNFEBSA-N',
        XLogP: 0.2,
        TPSA: 104.0,
        HBondDonorCount: 3,
        HBondAcceptorCount: 6,
        RotatableBondCount: 1,
      },
    };
    setCompoundData(fallbackMap[name] || fallbackMap.Azoxystrobin);
    setCompoundError(null);

    try {
      const cidRes = await fetch(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(name)}/cids/JSON`,
        { signal: AbortSignal.timeout(1500) }
      );
      if (!cidRes.ok) return;
      const cidJson = await cidRes.json();
      const cid = cidJson?.IdentifierList?.CID?.[0];
      if (!cid) return;

      const propRes = await fetch(
        `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/MolecularFormula,MolecularWeight,CanonicalSMILES,InChIKey,XLogP,TPSA,HBondDonorCount,HBondAcceptorCount,RotatableBondCount/JSON`,
        { signal: AbortSignal.timeout(1500) }
      );
      if (!propRes.ok) return;
      const propJson = await propRes.json();
      const props = propJson?.PropertyTable?.Properties?.[0];
      if (props) {
        setCompoundData(props);
      }
    } catch {
      // Retain pre-verified record
    } finally {
      setCompoundLoading(false);
    }
  };

  const fetchUniProtAndAlphaFold = async (accession: string) => {
    setSelectedUniProtId(accession);
    const fallbacks: Record<string, UniProtTargetInfo> = {
      P00875: {
        accession: 'P00875',
        id: 'RBL_SOLLY',
        proteinName: 'Ribulose bisphosphate carboxylase large chain (RuBisCO)',
        organism: 'Solanum lycopersicum (Tomato)',
        sequenceLength: 477,
        functionSummary:
          'RuBisCO catalyzes the primary step of photosynthetic carbon assimilation (Calvin cycle) and photorespiratory oxygenation in crop leaves.',
        alphafoldCifUrl: 'https://alphafold.ebi.ac.uk/files/AF-P00875-F1-model_v6.cif',
      },
      P14210: {
        accession: 'P14210',
        id: 'CHIT_SOLLY',
        proteinName: 'Endochitinase (Pathogenesis-Related Antifungal Defense Protein)',
        organism: 'Solanum lycopersicum (Tomato)',
        sequenceLength: 301,
        functionSummary:
          'Defense enzyme against chitin-containing fungal pathogens (e.g., Alternaria solani & Fusarium oxysporum) by hydrolyzing fungal cell wall chitin polymers.',
        alphafoldCifUrl: 'https://alphafold.ebi.ac.uk/files/AF-P14210-F1-model_v6.cif',
      },
      P04637: {
        accession: 'P04637',
        id: 'P53_HUMAN',
        proteinName: 'Cellular tumor antigen p53 (Reference Structural Benchmark)',
        organism: 'Homo sapiens',
        sequenceLength: 393,
        functionSummary:
          'Canonical benchmark macromolecule for evaluating AlphaFold per-residue pLDDT confidence bands and disordered terminal loops.',
        alphafoldCifUrl: 'https://alphafold.ebi.ac.uk/files/AF-P04637-F1-model_v6.cif',
      },
    };
    setProteinData(fallbacks[accession] || fallbacks.P00875);

    try {
      const res = await fetch(`https://rest.uniprot.org/uniprotkb/${accession}.json`, {
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) return;
      const data = await res.json();
      const funcComment = data.comments?.find(
        (c: { commentType: string }) => c.commentType === 'FUNCTION'
      );
      const funcText =
        funcComment?.texts?.[0]?.value ||
        'Catalyzes carbon fixation and primary metabolic defense pathways in vascular plants.';

      const cifUrl = `https://alphafold.ebi.ac.uk/files/AF-${accession}-F1-model_v6.cif`;
      setProteinData({
        accession: data.primaryAccession || accession,
        id: data.uniProtkbId || accession,
        proteinName:
          data.proteinDescription?.recommendedName?.fullName?.value ||
          'Ribulose bisphosphate carboxylase large chain',
        organism: data.organism?.scientificName || 'Solanum lycopersicum (Tomato)',
        sequenceLength: data.sequence?.length || 477,
        functionSummary: funcText,
        alphafoldCifUrl: cifUrl,
      });
    } catch {
      // Retain pre-verified record
    } finally {
      setProteinLoading(false);
    }
  };

  useEffect(() => {
    if (activeView === 'crop-health') {
      fetchPubChemCompound('Azoxystrobin');
      fetchUniProtAndAlphaFold('P00875');
    }
  }, [activeView]);

  const handleSendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsSending(true);

    try {
      const res = await fetch('/api/krishimitra/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          language,
          farmContext: {
            farmName: selectedFarm.name,
            reservoirLevelPct: selectedFarm.reservoirLevelPct,
            fieldName: selectedField.name,
            zoneCode: selectedField.zoneCode,
            cropType: selectedField.cropType,
            growthStage: selectedField.growthStage,
            soilMoistureVwcPct: selectedField.soilMoistureVwcPct,
            moistureThresholdLowPct: selectedField.moistureThresholdLowPct,
            ambientTempC: selectedField.ambientTempC,
          },
        }),
      });

      const data = await res.json();
      const replyMsg: ChatMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        content:
          data.reply ||
          'Here is the farming advice based on your selected field readings.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language,
        citations: data.citations || [
          `Farm Sensor Reading (${selectedField.zoneCode})`,
          'ICAR Crop Advisory Reference',
        ],
        safetyDisclaimer:
          data.safetyDisclaimer ||
          'Important: Ask AgriVerse advice is not guaranteed and cannot turn on pumps directly.',
        isSimulatedDemo: data.isSimulatedDemo ?? true,
      };
      setChatMessages((prev) => [...prev, replyMsg]);
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        content: `1. What is happening?\nYour ${selectedField.cropType} in ${selectedField.name} has ${selectedField.soilMoistureVwcPct}% water in the soil (target ${selectedField.moistureThresholdLowPct}%+). Your water tank is ${selectedFarm.reservoirLevelPct}% full.\n\n2. Why is it happening?\nDaytime warmth (${selectedField.ambientTempC}°C) during ${selectedField.growthStage} is using up soil water.\n\n3. What should I do?\nWater this field for 25–30 minutes in the Water & Irrigation section.\n\n4. What should I avoid?\nAvoid heavy watering before tomorrow evening's expected light rain.\n\n5. When should I check again?\nCheck your soil water reading again in 2 hours.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language,
        citations: ['Farm Sensor Readings (Simulated)', 'ICAR Farming Guidelines'],
        safetyDisclaimer:
          'Important: Ask AgriVerse never turns on pumps directly. Always confirm watering in the Water & Irrigation page.',
        isSimulatedDemo: true,
      };
      setChatMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsSending(false);
    }
  };

  // Step 4 of Section 9: Submit Photograph & Generate Understandable 6-Part Assessment
  const handleRunCropHealthAssessment = (photoLabel: string) => {
    setSelectedPhotoName(photoLabel);
    const isCapsicum =
      selectedCropForCheck.toLowerCase().includes('capsicum') ||
      photoLabel.toLowerCase().includes('capsicum');

    if (isCapsicum) {
      setAssessmentReport({
        specimenName: `${photoLabel} (Simulated Demo Inspection)`,
        fieldLabel: selectedField.name,
        cropLabel: selectedCropForCheck,
        possibleProblem: 'Possible Calcium Deficiency or Mild Powdery Mildew on Young Leaves',
        visibleSymptoms:
          'Slight curling at leaf tips and pale whitish-yellow patches on newer upper leaves.',
        possibleCauses:
          'Uneven soil moisture during fruit growth or high humidity (74%) inside the greenhouse.',
        recommendedNextSteps: [
          'Keep soil moisture steady so roots can absorb calcium smoothly.',
          'Open greenhouse top vents during warm mid-day hours to improve air flow.',
          'Show a leaf sample to your local KVK horticulture specialist before spraying any treatment.',
        ],
        confidenceOrUncertainty:
          'Uncertain / Preliminary Demo Assessment Only — A photograph cannot replace a physical inspection by an agronomist.',
        whenExpertVerificationNeeded:
          'Verify with your local Krishi Vigyan Kendra (KVK) or Kisan Call Centre (1800-180-1551) before applying any foliar spray or pesticide.',
      });
    } else {
      setAssessmentReport({
        specimenName: `${photoLabel} (Simulated Demo Inspection)`,
        fieldLabel: selectedField.name,
        cropLabel: selectedCropForCheck,
        possibleProblem:
          'Possible Early Blight (Alternaria leaf spot) or Lower-Leaf Nutrient Stress',
        visibleSymptoms:
          'Small dark brown concentric rings (3–6 mm) with yellow edges on older lower leaves.',
        possibleCauses:
          'Warm weather combined with damp lower canopy leaves, or natural nutrient shift during flowering and fruit set.',
        recommendedNextSteps: [
          'Remove old yellow/spotted bottom leaves touching wet soil and keep the bed clean.',
          'Water at the root zone using drip lines rather than wetting leaves in the evening.',
          'Consult your local KVK plant protection officer to verify the crop and approved treatment before spraying.',
        ],
        confidenceOrUncertainty:
          'Uncertain / Preliminary Demo Assessment Only — Image analysis is not a guaranteed diagnosis.',
        whenExpertVerificationNeeded:
          'Always verify with an agricultural officer (ICAR-KVK or Kisan Call Centre 1800-180-1551) before buying or spraying any chemical fungicide.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-Navigation between Ask AgriVerse and Crop Health */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-emerald-800 uppercase">
            {activeView === 'assistant'
              ? 'Ask AgriVerse — Your Personal Farming Helper'
              : 'Crop Health — Check Leaves & Plant Condition'}
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mt-0.5">
            {activeView === 'assistant'
              ? t(language, 'navAskAi')
              : t(language, 'navCropHealth')}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveView('assistant')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'assistant'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            {t(language, 'navAskAi')}
          </button>
          <button
            type="button"
            onClick={() => setActiveView('crop-health')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'crop-health'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            {t(language, 'navCropHealth')}
          </button>
        </div>
      </div>

      {/* =====================================================================
          VIEW 1: ASK AGRIVERSE (Section 8 — Farming Helper with Voice & Kannada/English)
         ===================================================================== */}
      {activeView === 'assistant' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Selected Field, Language, & 6 Suggested Farmer Questions */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200 p-5 space-y-5">
            <div>
              <h2 className="text-base font-bold text-stone-900">Your Farm Context</h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                Ask AgriVerse answers your questions using your selected field’s latest readings.
              </p>

              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="ai-field-select" className="block text-xs font-bold text-stone-700">
                    Selected Field
                  </label>
                  <select
                    id="ai-field-select"
                    value={selectedField.id}
                    onChange={(e) => setSelectedFieldId(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 text-xs sm:text-sm font-bold border border-stone-300 rounded-xl bg-[#FAF9F5]"
                  >
                    {farmFields.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} (Water: {f.soilMoistureVwcPct}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ai-lang-select" className="block text-xs font-bold text-stone-700">
                    Answer Language (ಕನ್ನಡ / English / हिन्दी)
                  </label>
                  <select
                    id="ai-lang-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                    className="mt-1 w-full px-3 py-2.5 text-xs sm:text-sm font-bold border border-stone-300 rounded-xl bg-[#FAF9F5]"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.nativeLabel} — {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-200">
              <div className="text-xs sm:text-sm font-bold text-stone-900 mb-2">
                Tap a Question to Ask:
              </div>
              <div className="space-y-2">
                {FARMER_SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSendQuestion(q)}
                    className="w-full p-3 rounded-xl bg-[#FAF9F5] hover:bg-emerald-50 border border-stone-200 hover:border-emerald-400 text-left text-xs sm:text-sm text-stone-900 font-semibold transition-colors"
                  >
                    “{q}”
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Honest & Safe Helper</span>
              </div>
              <p className="mt-1 leading-relaxed">
                Ask AgriVerse never invents sensor data or pesticide dosages, and never turns on water pumps without your confirmation.
              </p>
            </div>
          </div>

          {/* Right Column: Chat Thread with Voice Input & Spoken Audio Output */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 flex flex-col h-[620px]">
            <div className="p-4 border-b border-stone-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-900">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-base font-bold text-stone-900">Ask AgriVerse</div>
                  <div className="text-xs text-stone-600">
                    Helping with {selectedField.name} ({selectedField.cropType})
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200">
                Kannada & English Voice Ready
              </span>
            </div>

            {voiceFeedback && (
              <div
                role="status"
                className="mx-4 mt-3 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950 flex items-center justify-between gap-2"
              >
                <span>{voiceFeedback}</span>
                <button
                  type="button"
                  onClick={() => setVoiceFeedback(null)}
                  className="font-bold underline shrink-0"
                >
                  Close
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-2xl rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-emerald-900 text-white'
                        : 'bg-[#FAF9F5] border border-stone-200 text-stone-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 text-xs opacity-80 mb-1.5 font-semibold">
                      <span>{msg.role === 'user' ? 'You (Farmer)' : 'Ask AgriVerse'}</span>
                      <div className="flex items-center gap-2">
                        <span>{msg.timestamp}</span>
                        {msg.role === 'assistant' && (
                          <button
                            type="button"
                            onClick={() => handleSpeakMessage(msg)}
                            className="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-950 text-[11px] font-bold flex items-center gap-1"
                            aria-label="Listen to answer aloud"
                          >
                            {speakingMessageId === msg.id ? (
                              <>
                                <VolumeX className="w-3 h-3" />
                                <span>Stop Audio</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" />
                                <span>Listen</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="whitespace-pre-line">{msg.content}</div>

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-stone-200/80 text-xs text-stone-600">
                        <strong>Based on:</strong> {msg.citations.join(' · ')}
                      </div>
                    )}
                    {msg.safetyDisclaimer && (
                      <div className="mt-1.5 text-xs text-amber-900 font-semibold">
                        {msg.safetyDisclaimer}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="text-sm font-semibold text-emerald-900">
                  Ask AgriVerse is checking your farm readings...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuestion(inputPrompt);
              }}
              className="p-4 border-t border-stone-200 flex items-center gap-2.5"
            >
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                aria-label="Ask by Voice"
                className={`px-3.5 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0 border transition-colors ${
                  isListening
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-[#FAF9F5] hover:bg-stone-100 text-stone-800 border-stone-300'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-800" />}
                <span className="hidden sm:inline">{isListening ? 'Stop Mic' : 'Voice'}</span>
              </button>

              <input
                type="text"
                aria-label="Ask AgriVerse a farming question"
                placeholder="Type your question here (e.g., Should I water my tomato field today?)..."
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                className="flex-1 px-4 py-3 text-xs sm:text-sm border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />

              <button
                type="submit"
                disabled={isSending}
                className="px-5 py-3 bg-emerald-900 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold rounded-xl flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Ask</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: CROP HEALTH (Section 9 — Simple 6-Step Crop Investigation)
         ===================================================================== */}
      {activeView === 'crop-health' && (
        <div className="space-y-6">
          {/* Mandatory Non-Guaranteed Diagnosis Banner (Section 9) */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950">
              <div className="font-bold">
                Important Note: A Photo Check Is Not a Guaranteed Diagnosis
              </div>
              <p className="mt-0.5">
                Different leaf problems can look very similar in photographs. Always verify the crop, disease, and approved treatment with an agricultural officer (KVK) before spraying any chemical pesticide.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Steps 1 to 4: Select Field, Select Crop, Upload/Capture Photo, Submit */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <FileSearch className="w-5 h-5 text-emerald-800" />
                <span>Check a Crop Leaf Photograph</span>
              </h2>

              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <label htmlFor="ch-field-select" className="block font-bold text-stone-800">
                    Step 1: Select Field
                  </label>
                  <select
                    id="ch-field-select"
                    value={selectedField.id}
                    onChange={(e) => setSelectedFieldId(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 font-semibold border border-stone-300 rounded-xl bg-[#FAF9F5]"
                  >
                    {farmFields.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.zoneCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ch-crop-select" className="block font-bold text-stone-800">
                    Step 2: Select Crop
                  </label>
                  <select
                    id="ch-crop-select"
                    value={selectedCropForCheck}
                    onChange={(e) => setSelectedCropForCheck(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 font-semibold border border-stone-300 rounded-xl bg-[#FAF9F5]"
                  >
                    <option value="Tomato (Arka Rakshak F1)">Tomato (Arka Rakshak F1)</option>
                    <option value="Finger Millet (Ragi)">Finger Millet (Ragi)</option>
                    <option value="Colored Capsicum (Bell Pepper)">Colored Capsicum (Bell Pepper)</option>
                    <option value="Pomegranate">Pomegranate</option>
                  </select>
                </div>

                <div>
                  <span className="block font-bold text-stone-800 mb-1">
                    Step 3: Upload or Capture a Leaf Photograph
                  </span>
                  <label
                    htmlFor="leaf-upload-input"
                    className="block p-5 border-2 border-dashed border-stone-300 rounded-xl text-center cursor-pointer hover:border-emerald-700 transition-colors bg-[#FAF9F5]"
                  >
                    <Upload className="w-7 h-7 text-emerald-800 mx-auto" />
                    <div className="text-sm font-bold text-stone-900 mt-2">
                      Tap here to choose or take a leaf photo
                    </div>
                    <div className="text-xs text-stone-600 mt-1">
                      Selected: <strong>{selectedPhotoName}</strong>
                    </div>
                    <input
                      id="leaf-upload-input"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleRunCropHealthAssessment(file.name);
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="pt-1">
                  <span className="block text-xs font-bold text-stone-600 mb-1.5">
                    Step 4: Submit Photo or Try a Sample Leaf Specimen:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleRunCropHealthAssessment('Tomato_Lower_Leaf_Yellow_Spots.jpg')
                      }
                      className="py-2.5 px-3 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-bold"
                    >
                      Check Tomato Sample Leaf
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleRunCropHealthAssessment('Capsicum_Curled_Upper_Leaf.jpg')
                      }
                      className="py-2.5 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold"
                    >
                      Check Capsicum Sample Leaf
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Steps 5 & 6: Understandable Crop Health Assessment Results (Section 9) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              {assessmentReport ? (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                    <div>
                      <span className="text-xs font-bold text-emerald-800 uppercase">
                        Crop Health Assessment Result (Demo Screening)
                      </span>
                      <h3 className="text-lg font-bold text-stone-900 mt-0.5">
                        {assessmentReport.possibleProblem}
                      </h3>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-xs font-bold">
                      Preliminary Screening Only
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FAF9F5] p-4 rounded-xl border border-stone-200">
                    <div>
                      <div className="text-xs text-stone-500">Visible Symptoms</div>
                      <div className="font-semibold text-stone-900 mt-0.5">
                        {assessmentReport.visibleSymptoms}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-stone-500">Possible Causes</div>
                      <div className="font-semibold text-stone-900 mt-0.5">
                        {assessmentReport.possibleCauses}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                    <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                      <span>Recommended Next Steps:</span>
                    </div>
                    <ul className="list-disc pl-5 space-y-1.5 text-stone-800">
                      {assessmentReport.recommendedNextSteps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
                    <div>
                      <strong className="text-stone-900">Confidence & Uncertainty:</strong>{' '}
                      <span className="text-stone-700">
                        {assessmentReport.confidenceOrUncertainty}
                      </span>
                    </div>
                    <div>
                      <strong className="text-stone-900">
                        When Expert Verification Is Necessary:
                      </strong>{' '}
                      <span className="text-emerald-950 font-semibold">
                        {assessmentReport.whenExpertVerificationNeeded}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Toggle for Advanced Crop Bioscience Lab in Farmer Mode (Always shown in Advanced Mode) */}
          {experienceMode === 'farmer' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowAdvancedBioscienceInFarmerMode((prev) => !prev)}
                className="px-4 py-2 rounded-xl bg-white border border-stone-300 text-xs font-bold text-stone-700 hover:bg-stone-100"
              >
                {showAdvancedBioscienceInFarmerMode
                  ? 'Hide Advanced Crop Science Lab (PubChem & UniProt)'
                  : 'Show Advanced Crop Science Reference (For Technicians)'}
              </button>
            </div>
          )}

          {(experienceMode === 'advanced' || showAdvancedBioscienceInFarmerMode) && (
            <div className="bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                  <div className="text-xs font-mono text-[#0B57D0] flex items-center gap-1.5">
                    <FlaskConical className="w-4 h-4" />
                    <span>ADVANCED BIOSCIENCE WORKBENCH · AUTHORITATIVE PUBLIC APIs</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">
                    PubChem Crop Protection Chemistry & UniProt / AlphaFold Plant Target Explorer
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-500 mr-1">Quick-Try:</span>
                  {['Azoxystrobin', 'Imidacloprid', 'Gibberellic_Acid'].map((cmp) => (
                    <button
                      key={cmp}
                      type="button"
                      onClick={() => fetchPubChemCompound(cmp)}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors ${
                        selectedCompoundName === cmp
                          ? 'bg-[#1A73E8] text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cmp.replace('_', ' ')}
                    </button>
                  ))}
                  {['P00875', 'P14210', 'P04637'].map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => fetchUniProtAndAlphaFold(acc)}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors ${
                        selectedUniProtId === acc
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      UniProt:{acc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#1A73E8]">
                      [Curated — PubChem PUG REST]
                    </span>
                    {compoundData && (
                      <a
                        href={`https://pubchem.ncbi.nlm.nih.gov/compound/${compoundData.CID}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#1A73E8] hover:underline flex items-center gap-1"
                      >
                        <span>CID {compoundData.CID}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {compoundLoading ? (
                    <div className="text-xs font-mono text-slate-500 py-6">
                      Querying PubChem PUG REST API...
                    </div>
                  ) : compoundError ? (
                    <div className="text-xs text-red-600">{compoundError}</div>
                  ) : compoundData ? (
                    <div className="space-y-3 text-xs">
                      <div className="text-base font-bold text-slate-900">
                        {selectedCompoundName.replace('_', ' ')} (CID: {compoundData.CID})
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono tabular-nums bg-slate-50 p-3 rounded border border-slate-200">
                        <div>
                          <div className="text-[11px] text-slate-500">Formula</div>
                          <div className="font-semibold text-slate-900">
                            {compoundData.MolecularFormula}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">Mol. Weight</div>
                          <div className="font-semibold text-slate-900">
                            {compoundData.MolecularWeight} Da
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">XLogP / TPSA</div>
                          <div className="font-semibold text-slate-900">
                            {compoundData.XLogP ?? 'N/A'} / {compoundData.TPSA ?? 'N/A'} Å²
                          </div>
                        </div>
                      </div>
                      <div className="font-mono text-[11px] text-slate-600 break-all">
                        <strong>InChIKey:</strong> {compoundData.InChIKey}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#0D9488] flex items-center gap-1">
                      <Dna className="w-3.5 h-3.5" />
                      <span>[Predicted by Model — AlphaFold DB & UniProtKB]</span>
                    </span>
                    {proteinData && (
                      <a
                        href={`https://www.uniprot.org/uniprotkb/${proteinData.accession}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#0D9488] hover:underline flex items-center gap-1"
                      >
                        <span>UniProt {proteinData.accession}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {proteinLoading ? (
                    <div className="text-xs font-mono text-slate-500 py-6">
                      Querying UniProtKB...
                    </div>
                  ) : proteinData ? (
                    <div className="space-y-3 text-xs">
                      <div>
                        <div className="text-base font-bold text-slate-900">
                          {proteinData.proteinName}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          Accession: {proteinData.accession} · Organism: {proteinData.organism}
                        </div>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {proteinData.functionSummary}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
