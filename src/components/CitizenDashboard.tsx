import React, { useState, useRef, useEffect } from 'react';
import { Complaint, LocationData, AIAnalysis } from '../types';
import { 
  FileText, Camera, MapPin, Mic, Send, History, CheckCircle2, 
  Clock, AlertTriangle, HelpCircle, RefreshCw, Star, Image as ImageIcon 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../lib/translations';

interface CitizenDashboardProps {
  complaints: Complaint[];
  onSubmitComplaint: (complaintData: {
    title: string;
    description: string;
    location: LocationData;
    imageBase64?: string;
    isAudio?: boolean;
    originalTranscription?: string;
    detectedLanguage?: string;
  }) => Promise<void>;
  onAddFeedback: (complaintId: string, rating: number, comment: string) => Promise<void>;
  isLoading: boolean;
}

export default function CitizenDashboard({ 
  complaints, onSubmitComplaint, onAddFeedback, isLoading 
}: CitizenDashboardProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAudioComplaint, setIsAudioComplaint] = useState(false);
  const [selectedSample, setSelectedSample] = useState<string | null>(null);

  // Real voice recording states and refs
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [originalTranscription, setOriginalTranscription] = useState<string | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Simulated GPS Location
  const [latitude, setLatitude] = useState(28.6139);
  const [longitude, setLongitude] = useState(77.2090);
  const [address, setAddress] = useState('Sector 4 Metro Rd, New Delhi, Ward 7');

  // Feedback State
  const [feedbackComplaintId, setFeedbackComplaintId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  // Sample Issues with Dual Language translations
  const SAMPLE_ISSUES = [
    {
      id: 'pothole',
      title: language === 'en' ? 'Severe Road Damage and Potholes' : 'गंभीर सड़क क्षति और गड्ढे',
      description: language === 'en' 
        ? 'There are deep potholes on the Main Boulevard Road of Sector 4. It causes massive traffic jams during peak hours and is highly dangerous for two-wheelers. Water is also pooling in these craters.'
        : 'सेक्टर 4 की मुख्य बुलेवार्ड सड़क पर गहरे गड्ढे हैं। यह व्यस्त घंटों के दौरान भारी ट्रैफिक जाम का कारण बनता है और दोपहिया वाहनों के लिए अत्यधिक खतरनाक है। इन गड्ढों में पानी भी जमा हो रहा है।',
      category: 'Roads & Infrastructure',
      image: 'https://images.unsplash.com/photo-1597950541172-1b1cb9fe51db?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'garbage',
      title: language === 'en' ? 'Overflowing Garbage Bin in Alleyways' : 'गलियों में कूड़ेदान का ओवरफ्लो होना',
      description: language === 'en'
        ? 'Municipal waste has not been collected in Ward 3 for the past four days. The community bins are overflowing onto the residential street. It is attracting stray animals and generating a terrible stench.'
        : 'वार्ड 3 में पिछले चार दिनों से नगर निगम का कचरा एकत्र नहीं किया गया है। सामुदायिक कचरा पात्र रिहायशी सड़कों पर बह रहे हैं। यह आवारा पशुओं को आकर्षित कर रहा है और भयानक दुर्गंध पैदा कर रहा है।',
      category: 'Sanitation & Waste',
      image: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80'
    },
    {
      id: 'water',
      title: language === 'en' ? 'Water Pipeline Burst and Flooding' : 'पानी की पाइपलाइन फटना और बाढ़',
      description: language === 'en'
        ? 'A major water main pipe has ruptured near the community playground. Clean drinking water is spraying out at high pressure, flooding the nearby walking path and draining into the sewer.'
        : 'सामुदायिक खेल के मैदान के पास एक मुख्य पानी का पाइप फट गया है। साफ पीने का पानी तेज दबाव में बाहर निकल रहा है, जिससे पास का पैदल मार्ग जलमग्न हो गया है और सीवर में बह रहा है।',
      category: 'Water Supply',
      image: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=600&q=80'
    }
  ];

  // Handle Voice simulation
  const handleSimulateVoice = () => {
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      setIsAudioComplaint(true);
      setSelectedImage('https://images.unsplash.com/photo-1509024644558-2f56ce76c490?auto=format&fit=crop&w=600&q=80');
      if (language === 'en') {
        setTitle('Dangerous Broken Streetlight Array');
        setDescription('Four consecutive streetlights on Sector 12 Cross Road have been completely out for over 10 days. The entire stretch becomes pitch black by 7 PM, creating a severe public safety hazard and sparking robbery concerns among local women and elderly.');
        setAddress('Cross Road 12, Block B, New Delhi, Ward 3');
      } else {
        setTitle('खतरनाक टूटी हुई स्ट्रीटलाइट्स');
        setDescription('सेक्टर 12 क्रॉस रोड पर लगातार चार स्ट्रीटलाइट्स 10 दिनों से अधिक समय से पूरी तरह से बंद हैं। शाम 7 बजे तक पूरा इलाका पूरी तरह से अंधेरा हो जाता है, जिससे सार्वजनिक सुरक्षा को गंभीर खतरा पैदा हो गया है और स्थानीय महिलाओं और बुजुर्गों में चोरी की चिंता बढ़ गई है।');
        setAddress('क्रॉस रोड 12, ब्लॉक बी, नई दिल्ली, वार्ड 3');
      }
      setLatitude(28.6250);
      setLongitude(77.2180);
    }, 2000);
  };

  // Stop active recording timer
  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Start Real Voice Recording
  const startRecording = async () => {
    try {
      setRecordingError(null);
      setIsAudioComplaint(false);
      setDetectedLanguage(null);
      setOriginalTranscription(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
        ? 'audio/webm' 
        : MediaRecorder.isTypeSupported('audio/ogg')
        ? 'audio/ogg'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        // Stop all audio tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
        
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size === 0) return;

        // Convert Blob to Base64
        setIsTranscribing(true);
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Data = reader.result as string;
          try {
            const res = await fetch('/api/transcribe-audio', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64Data,
                mimeType
              })
            });

            if (!res.ok) {
              throw new Error('Transcription API returned error');
            }

            const data = await res.json();
            if (data.title && data.description) {
              setTitle(data.title);
              setDescription(data.description);
              setIsAudioComplaint(true);
              setDetectedLanguage(data.language);
              setOriginalTranscription(data.originalTranscription);
            }
          } catch (err: any) {
            console.error('Audio transcription failed:', err);
            setRecordingError(language === 'en' ? 'Failed to transcribe audio. Please try again.' : 'ऑडियो ट्रांसक्राइब करने में विफल। कृपया पुन: प्रयास करें।');
          } finally {
            setIsTranscribing(false);
          }
        };
      };

      recorder.start(250); // Get chunks every 250ms
      setIsRecording(true);
      setRecordingSeconds(0);
      
      timerRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);

    } catch (err: any) {
      console.error('Failed to access microphone:', err);
      setRecordingError(
        language === 'en' 
          ? 'Microphone access denied or unsupported. Falling back to simulation.'
          : 'माइक्रोफ़ोन एक्सेस अस्वीकृत या असमर्थित। सिमुलेशन पर वापस जा रहे हैं।'
      );
      // Fallback to simulation
      handleSimulateVoice();
    }
  };

  // Stop Real Voice Recording
  const stopRecording = () => {
    stopTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  // Cancel Recording without processing
  const cancelRecording = () => {
    stopTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  // Helper to format recording elapsed seconds
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      stopTimer();
    };
  }, []);

  // Populate form with preloaded samples
  const selectSample = (sampleId: string) => {
    const sample = SAMPLE_ISSUES.find(s => s.id === sampleId);
    if (sample) {
      setTitle(sample.title);
      setDescription(sample.description);
      setSelectedImage(sample.image);
      setSelectedSample(sampleId);
      setIsAudioComplaint(false);

      // Randomize coordinates slightly for visual map scatter
      const randomOffsetLat = (Math.random() - 0.5) * 0.04;
      const randomOffsetLng = (Math.random() - 0.5) * 0.04;
      setLatitude(28.6139 + randomOffsetLat);
      setLongitude(77.2090 + randomOffsetLng);
      
      const wardNum = Math.floor(Math.random() * 8) + 1;
      if (language === 'en') {
        setAddress(`Block ${sampleId === 'pothole' ? 'C' : sampleId === 'garbage' ? 'E' : 'F'}, Sector 4, New Delhi, Ward ${wardNum}`);
      } else {
        setAddress(`ब्लॉक ${sampleId === 'pothole' ? 'C' : sampleId === 'garbage' ? 'E' : 'F'}, सेक्टर 4, नई दिल्ली, वार्ड ${wardNum}`);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setSelectedSample(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearForm = () => {
    setTitle('');
    setDescription('');
    setSelectedImage(null);
    setIsAudioComplaint(false);
    setSelectedSample(null);
    setOriginalTranscription(null);
    setDetectedLanguage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) return;

    await onSubmitComplaint({
      title,
      description,
      location: { latitude, longitude, address },
      imageBase64: selectedImage || undefined,
      isAudio: isAudioComplaint,
      originalTranscription: originalTranscription || undefined,
      detectedLanguage: detectedLanguage || undefined
    });

    clearForm();
    setActiveTab('history');
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackComplaintId) return;
    await onAddFeedback(feedbackComplaintId, rating, feedbackComment);
    setFeedbackComplaintId(null);
    setRating(5);
    setFeedbackComment('');
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 sm:px-8 space-y-8">
      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 mb-6 flex-wrap">
        <button
          onClick={() => setActiveTab('submit')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all font-display cursor-pointer ${
            activeTab === 'submit'
              ? 'border-[#FF671F] text-[#FF671F]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText size={16} /> {t('submitNewGrievance')}
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 py-3 px-6 text-sm font-bold border-b-2 transition-all font-display cursor-pointer ${
            activeTab === 'history'
              ? 'border-[#FF671F] text-[#FF671F]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History size={16} /> {t('trackMyGrievances')} ({complaints.length})
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'submit' ? (
          <motion.div
            key="submit"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
          {/* Main Submission Form */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2 font-display">
              {t('fileOfficialForm')}
              <span className="text-xs font-normal text-slate-500">({t('directToAi')})</span>
            </h2>



            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t('grievanceTitle')}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('titlePlaceholder')}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-4 focus:ring-orange-500/5 focus:border-[#FF671F] outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  {t('descriptionLabel')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('descriptionPlaceholder')}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-4 focus:ring-orange-500/5 focus:border-[#FF671F] outline-none resize-none transition-all"
                />
              </div>

              {/* Multimedia inputs Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Image Upload Block */}
                <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <Camera size={14} className="text-slate-500" /> {language === 'en' ? 'Image Evidence' : 'छवि साक्ष्य'}
                    </h4>
                    <p className="text-xxs text-slate-500 mb-3">
                      {language === 'en' ? 'Upload photo evidence. AI Vision analyzes damage.' : 'तस्वीर साक्ष्य अपलोड करें। एआई विजन क्षति का विश्लेषण करता है।'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-slate-250 rounded-xl text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-50 transition-all shadow-sm">
                      <ImageIcon size={14} /> {language === 'en' ? 'Choose File' : 'फ़ाइल चुनें'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </label>
                    {selectedImage ? (
                      <div className="flex items-center gap-1 text-emerald-600 font-semibold text-xs">
                        <CheckCircle2 size={14} /> {language === 'en' ? 'Attached' : 'संलग्न'}
                        <button
                          type="button"
                          onClick={() => { setSelectedImage(null); setSelectedSample(null); }}
                          className="text-slate-400 hover:text-red-500 ml-1 text-xxs font-bold cursor-pointer"
                        >
                          ✕ Remove
                        </button>
                      </div>
                    ) : (
                      <span className="text-xxs text-slate-400">{language === 'en' ? 'No file selected' : 'कोई फ़ाइल नहीं चुनी गई'}</span>
                    )}
                  </div>
                </div>

                {/* Voice / Audio Complaint Block */}
                <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <Mic size={14} className="text-slate-500" /> {language === 'en' ? 'Voice Complaint with Real NLP' : 'आवाज शिकायत (रियल एनएलपी)'}
                    </h4>
                    <p className="text-xxs text-slate-500 mb-3">
                      {language === 'en' 
                        ? 'Record live in any language (Hindi, English, regional). AI will transcribe, translate, and structure the grievance automatically.' 
                        : 'किसी भी भाषा में रिकॉर्ड करें (हिंदी, अंग्रेजी, क्षेत्रीय)। एआई स्वचालित रूप से शिकायत का अनुवाद और संरचना करेगा।'}
                    </p>
                  </div>

                  {recordingError && (
                    <p className="text-xxs text-red-600 font-bold bg-red-50 border border-red-100 p-2 rounded-lg mb-3">
                      ⚠️ {recordingError}
                    </p>
                  )}

                  <div className="space-y-3">
                    {/* Active Recording State */}
                    {isRecording ? (
                      <div className="bg-red-50 border border-red-100 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
                          <span className="text-xs font-bold text-red-700">
                            {language === 'en' ? 'Recording live...' : 'लाइव रिकॉर्डिंग...'}
                          </span>
                          <span className="text-xs font-mono font-bold bg-red-100 px-2 py-0.5 rounded text-red-800">
                            {formatTime(recordingSeconds)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={stopRecording}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xxs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                          >
                            ⏹️ {language === 'en' ? 'Stop & Transcribe' : 'रोकें और अनुवाद करें'}
                          </button>
                          <button
                            type="button"
                            onClick={cancelRecording}
                            className="px-2 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xxs font-bold rounded-lg transition-all cursor-pointer"
                          >
                            ✕ {language === 'en' ? 'Cancel' : 'रद्द करें'}
                          </button>
                        </div>
                      </div>
                    ) : isTranscribing ? (
                      /* Active Transcribing State */
                      <div className="bg-orange-50 border border-orange-100 rounded-xl p-3.5 flex items-center justify-center gap-2.5">
                        <RefreshCw size={14} className="animate-spin text-[#FF671F]" />
                        <span className="text-xxs text-orange-950 font-bold animate-pulse">
                          {language === 'en' ? 'AI NLP Engine transcribing & translating voice...' : 'एआई एनएलपी आवाज को ट्रांसक्राइब और अनुवाद कर रहा है...'}
                        </span>
                      </div>
                    ) : (
                      /* Standard / idle state */
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={startRecording}
                          className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#000080] hover:bg-[#000060] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                        >
                          <Mic size={14} />
                          {language === 'en' ? '🎙️ Record Live Voice' : '🎙️ लाइव आवाज रिकॉर्ड करें'}
                        </button>
                        <button
                          type="button"
                          onClick={handleSimulateVoice}
                          className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-slate-250 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                        >
                          <span>⚡</span> {language === 'en' ? 'Quick Simulate' : 'त्वरित अनुकरण'}
                        </button>
                      </div>
                    )}

                    {/* Results of Voice processing */}
                    {isAudioComplaint && !isRecording && !isTranscribing && (
                      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-bold">
                          <CheckCircle2 size={14} />
                          <span>{language === 'en' ? 'Voice Transcribed Successfully!' : 'आवाज सफलतापूर्वक ट्रांसक्राइब की गई!'}</span>
                        </div>
                        {detectedLanguage && (
                          <p className="text-[10px] text-slate-600 font-medium">
                            <strong>{language === 'en' ? 'Detected Language:' : 'खोजी गई भाषा:'}</strong> <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">{detectedLanguage}</span> • {language === 'en' ? 'Structured via NLP into English Ticket' : 'एनएलपी के माध्यम से अंग्रेजी टिकट में सुव्यवस्थित'}
                          </p>
                        )}
                        {originalTranscription && (
                          <div className="bg-white/60 p-2 rounded border border-emerald-100/50 text-[10px] text-slate-600 italic line-clamp-2">
                            "{originalTranscription}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Location Selector (Simulated Address & Geo) */}
              <div className="p-5 border border-slate-200 rounded-2xl bg-slate-50/50">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <MapPin size={14} className="text-[#FF671F]" /> {t('gpsLocation')}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xxs text-slate-400 font-bold mb-1">{t('detectedAddress')}</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#FF671F]/10 focus:border-[#FF671F]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xxs text-slate-400 font-bold mb-1">{t('latitude')}</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={latitude}
                        onChange={(e) => setLatitude(parseFloat(e.target.value))}
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs bg-slate-100 cursor-not-allowed text-slate-500"
                        disabled
                      />
                    </div>
                    <div>
                      <label className="block text-xxs text-slate-400 font-bold mb-1">{t('longitude')}</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={longitude}
                        onChange={(e) => setLongitude(parseFloat(e.target.value))}
                        className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-xs bg-slate-100 cursor-not-allowed text-slate-500"
                        disabled
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex justify-between items-center text-xxs text-slate-500">
                  <span>🗺️ {language === 'en' ? 'Geo-coordinates stored securely' : 'जियो-समन्वय सुरक्षित रूप से सहेजे गए'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const lat = 28.6139 + (Math.random() - 0.5) * 0.05;
                      const lng = 77.2090 + (Math.random() - 0.5) * 0.05;
                      setLatitude(lat);
                      setLongitude(lng);
                      setAddress(`Sector ${Math.floor(Math.random() * 15) + 1} Chowk, Ward ${Math.floor(Math.random() * 8) + 1}`);
                    }}
                    className="text-[#FF671F] hover:underline font-bold cursor-pointer"
                  >
                    🔄 {language === 'en' ? 'Refresh Coordinates' : 'निर्देशांक ताज़ा करें'}
                  </button>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={clearForm}
                  className="px-4 py-2.5 bg-white border border-slate-250 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-all cursor-pointer"
                >
                  {t('clearForm')}
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !title || !description}
                  className="flex items-center gap-1.5 px-6 py-2.5 bg-[#FF671F] text-white text-xs font-bold rounded-xl hover:bg-[#FF671F]/90 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> {t('submitting')}
                    </>
                  ) : (
                    <>
                      <Send size={14} /> {t('submitComplaintBtn')}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Sidebar Sample templates */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5 font-display">
              <CheckCircle2 size={16} className="text-[#FF671F]" /> {t('quickTemplates')}
            </h3>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed font-sans">
              {t('quickTemplatesDesc')}
            </p>

            <div className="space-y-3">
              {SAMPLE_ISSUES.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => selectSample(sample.id)}
                  className={`w-full text-left p-4 border rounded-xl transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                    selectedSample === sample.id
                      ? 'border-[#FF671F] bg-orange-50/10 ring-1 ring-[#FF671F]'
                      : 'border-slate-200 hover:border-orange-300 hover:bg-slate-50/30'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1.5 gap-2">
                    <span className="text-xs font-bold text-slate-900 leading-tight font-display">
                      {sample.title}
                    </span>
                    <span className="inline-block px-2 py-0.5 bg-orange-50 text-[#FF671F] rounded-full text-[9px] font-bold uppercase tracking-wider flex-shrink-0">
                      {sample.category.split(' ')[0]}
                    </span>
                  </div>
                  <p className="text-xxs text-slate-500 line-clamp-2 leading-normal">
                    {sample.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
          </motion.div>
        ) : (
          /* History Dashboard (View complaints history) */
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="space-y-6"
          >
          <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2 font-display">
            {language === 'en' ? 'Personal Complaint Registry Status' : 'व्यक्तिगत शिकायत रजिस्ट्री स्थिति'}
            <span className="text-xs font-normal text-slate-500">({complaints.length} {language === 'en' ? 'Filed Grievances' : 'दर्ज शिकायतें'})</span>
          </h2>

          {complaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm">
              <History size={40} className="mx-auto text-slate-300 mb-3" />
              <p className="text-sm font-bold text-slate-800">{t('noGrievancesYet')}</p>
              <p className="text-xs text-slate-500 mt-1">{t('noGrievancesSub')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {complaints.map((complaint) => {
                const isResolved = complaint.status === 'resolved' || complaint.status === 'closed';
                
                // Color mapping for Statuses
                const statusColors: Record<string, string> = {
                  pending: 'bg-amber-50 text-amber-700 border-amber-200',
                  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
                  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  resolved_pending_approval: 'bg-violet-50 text-violet-700 border-violet-200 animate-pulse',
                  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                  closed: 'bg-slate-50 text-slate-700 border-slate-200'
                };

                // Localized statuses
                const localizedStatus: Record<string, string> = {
                  pending: t('pending'),
                  assigned: t('assigned'),
                  in_progress: t('in_progress'),
                  resolved_pending_approval: language === 'en' ? 'Pending MP Approval' : 'प्रतिनिधि अनुमोदन लंबित',
                  resolved: t('resolved'),
                  closed: language === 'en' ? 'Closed' : 'बंद'
                };
 
                return (
                  <div key={complaint.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-all p-6">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="text-base font-bold text-slate-900 leading-snug font-display">
                            {complaint.title}
                          </h3>
                          <span className={`px-2.5 py-0.5 border rounded-full text-xxs font-bold uppercase tracking-wider ${statusColors[complaint.status] || 'bg-slate-50 text-slate-750 border-slate-200'}`}>
                            {localizedStatus[complaint.status] || complaint.status}
                          </span>
                          {complaint.aiAnalysis?.urgency && (
                            <span className="px-2.5 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-full text-xxs font-bold">
                              {language === 'en' ? 'AI Urgency' : 'एआई तात्कालिकता'}: {complaint.aiAnalysis.urgency}/10
                            </span>
                          )}
                        </div>
                        <p className="text-xxs text-slate-400 font-medium">
                          ID: <span className="font-mono">{complaint.id}</span> • {t('dateFiled')} {new Date(complaint.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      {/* Complaint Timeline Tracker visual representation */}
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 md:self-center bg-slate-50 border border-slate-150 px-4 py-2 rounded-xl">
                        <div className="flex items-center text-xxs font-bold text-slate-500 uppercase tracking-wider">
                          <span className="h-2.5 w-2.5 rounded-full mr-1.5 bg-amber-500"></span>
                          {language === 'en' ? 'Submitted' : 'दर्ज'}
                        </div>
                        <div className="h-0.5 w-3 bg-slate-200"></div>
                        
                        <div className="flex items-center text-xxs font-bold text-slate-500 uppercase tracking-wider">
                          <span className={`h-2.5 w-2.5 rounded-full mr-1.5 ${complaint.status !== 'pending' ? 'bg-blue-500' : 'bg-slate-300'}`}></span>
                          {language === 'en' ? 'Assigned' : 'सौंपा'}
                        </div>
                        <div className="h-0.5 w-3 bg-slate-200"></div>
                        
                        <div className="flex items-center text-xxs font-bold text-slate-500 uppercase tracking-wider">
                          <span className={`h-2.5 w-2.5 rounded-full mr-1.5 ${['in_progress', 'resolved_pending_approval', 'resolved', 'closed'].includes(complaint.status) ? 'bg-indigo-500' : 'bg-slate-300'}`}></span>
                          {language === 'en' ? 'Working' : 'प्रगति पर'}
                        </div>
                        <div className="h-0.5 w-3 bg-slate-200"></div>
                        
                        <div className="flex items-center text-xxs font-bold text-slate-500 uppercase tracking-wider">
                          <span className={`h-2.5 w-2.5 rounded-full mr-1.5 ${['resolved', 'closed'].includes(complaint.status) ? 'bg-emerald-500' : complaint.status === 'resolved_pending_approval' ? 'bg-violet-500 animate-pulse' : 'bg-slate-300'}`}></span>
                          {complaint.status === 'resolved_pending_approval' ? (language === 'en' ? 'Approving' : 'अनुमोदन लंबित') : (language === 'en' ? 'Approved' : 'अनुमोदित')}
                        </div>
                        <div className="h-0.5 w-3 bg-slate-200"></div>

                        <div className="flex items-center text-xxs font-bold text-slate-500 uppercase tracking-wider">
                          <span className={`h-2.5 w-2.5 rounded-full mr-1.5 ${complaint.status === 'closed' ? 'bg-slate-600' : complaint.status === 'resolved' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                          {complaint.status === 'closed' ? (language === 'en' ? 'Closed' : 'बंद') : (language === 'en' ? 'Resolved' : 'समाधान')}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
                      <div className="lg:col-span-2 space-y-4">
                        <div>
                          <p className="text-xxs font-bold text-slate-400 uppercase tracking-wider mb-1">{language === 'en' ? 'CITIZEN GRIEVANCE' : 'नागरिक शिकायत विवरण'}</p>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{complaint.description}</p>
                        </div>

                        {complaint.location.address && (
                          <div className="flex items-center gap-1.5 text-xxs text-slate-500 font-bold">
                            <MapPin size={12} className="text-blue-600" />
                            <span>{language === 'en' ? 'Location' : 'स्थान'}: {complaint.location.address}</span>
                          </div>
                        )}

                        {/* Before & After Comparison or Image Evidence */}
                        {isResolved || complaint.status === 'resolved_pending_approval' ? (
                          <div className="space-y-4 pt-3 border-t border-slate-100">
                            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">{language === 'en' ? 'Resolution Details & Evidence' : 'समाधान विवरण और साक्ष्य'}</h4>
                            
                            {/* Side-by-Side Photos */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {/* Before photo */}
                              <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                                <span className="inline-block px-2 py-0.5 bg-red-100 text-red-800 text-[9px] font-extrabold rounded-md uppercase tracking-wider mb-2">
                                  {language === 'en' ? 'Before (Complaint)' : 'पहले (शिकायत)'}
                                </span>
                                {complaint.imageUrl ? (
                                  <img 
                                    src={complaint.imageUrl} 
                                    alt="Before Evidence" 
                                    className="h-36 w-full rounded-lg border border-slate-200 object-cover shadow-xs"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="h-36 w-full rounded-lg border border-dashed border-slate-300 bg-slate-100/50 flex items-center justify-center text-slate-400 text-xxs font-medium italic">
                                    {language === 'en' ? 'No photo attached' : 'कोई फोटो नहीं'}
                                  </div>
                                )}
                              </div>

                              {/* After photo */}
                              <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-150">
                                <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-extrabold rounded-md uppercase tracking-wider mb-2 animate-pulse">
                                  {language === 'en' ? 'After (Resolution)' : 'बाद में (समाधान)'}
                                </span>
                                {complaint.completion_photo ? (
                                  <img 
                                    src={complaint.completion_photo} 
                                    alt="After Resolution" 
                                    className="h-36 w-full rounded-lg border border-emerald-200 object-cover shadow-xs"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="h-36 w-full rounded-lg border border-dashed border-emerald-200 bg-emerald-50 flex flex-col items-center justify-center text-emerald-600 p-4 text-center">
                                    <CheckCircle2 size={24} className="text-emerald-500 mb-1" />
                                    <span className="text-[10px] font-bold uppercase tracking-wider leading-tight">
                                      {language === 'en' ? 'Work Completed' : 'काम पूरा हुआ'}
                                    </span>
                                    <span className="text-[9px] text-emerald-600 mt-0.5">
                                      {language === 'en' ? 'Verified by Officer' : 'अधिकारी द्वारा सत्यापित'}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Reports & Remarks Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                              {/* Officer Report */}
                              {complaint.completion_report && (
                                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                                  <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                    👷 {language === 'en' ? "On-Site Officer's Report" : 'ऑन-साइट अधिकारी की रिपोर्ट'}
                                  </h5>
                                  <p className="text-xs text-slate-700 italic leading-relaxed">
                                    "{complaint.completion_report}"
                                  </p>
                                </div>
                              )}

                              {/* Representative Approval Remarks */}
                              {complaint.representative_remarks && (
                                <div className="bg-violet-50/50 p-3.5 rounded-xl border border-violet-100">
                                  <h5 className="text-[10px] font-bold text-violet-700 uppercase tracking-wider mb-1">
                                    🏛️ {language === 'en' ? 'Constituency MP Verification Remarks' : 'क्षेत्रीय सांसद सत्यापन टिप्पणी'}
                                  </h5>
                                  <p className="text-xs text-slate-700 italic leading-relaxed">
                                    "{complaint.representative_remarks}"
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          /* Normal Before Image preview for active states */
                          complaint.imageUrl && (
                            <div className="mt-2">
                              <span className="text-xxs font-bold text-slate-400 uppercase tracking-wider block mb-1">{language === 'en' ? 'Image Evidence Attached' : 'छवि साक्ष्य संलग्न'}</span>
                              <img 
                                src={complaint.imageUrl} 
                                alt="Evidence" 
                                className="max-h-36 rounded-xl border border-slate-200 shadow-sm object-contain"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          )
                        )}
                      </div>

                      {/* AI analysis panel */}
                      <div className="bg-slate-900 rounded-2xl p-6 text-white flex flex-col space-y-4 border border-slate-800">
                        <div className="flex items-center gap-1.5 border-b border-slate-850 pb-2">
                          <div className="p-1 bg-blue-500 rounded-md text-white">
                            <RefreshCw size={12} className="animate-spin" />
                          </div>
                          <span className="text-[10px] font-bold text-white uppercase tracking-wider">🤖 {language === 'en' ? 'AI Briefing & Routing' : 'एआई ब्रीफिंग और रूटिंग'}</span>
                        </div>

                        {complaint.aiAnalysis ? (
                          <div className="space-y-3 text-xs text-slate-300">
                            <div className="p-3.5 bg-slate-800 rounded-xl border-l-4 border-blue-500">
                              <p className="text-[10px] font-bold text-blue-400 uppercase tracking-tighter">{t('aiSummary')}</p>
                              <p className="text-xs italic leading-relaxed text-slate-200 mt-0.5">"{complaint.aiAnalysis.summary}"</p>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('category')}</p>
                                <p className="text-xs font-bold text-slate-100">{complaint.aiAnalysis.category}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('recommendedDept')}</p>
                                <p className="text-xs font-bold text-slate-100">{complaint.aiAnalysis.departmentRecommendation.split(' ')[0]}</p>
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('detectedKeywords')}</p>
                              <div className="flex flex-wrap gap-1">
                                {complaint.aiAnalysis.keywords.map((tag) => (
                                  <span key={tag} className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded-full text-xxs font-semibold border border-slate-700/50">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center py-6 text-xxs text-slate-400">
                            <Clock size={12} className="mr-1 animate-spin" /> {language === 'en' ? 'AI analyzing complaint metadata...' : 'एआई शिकायत का विश्लेषण कर रहा है...'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Feedback loop area */}
                    {isResolved && (
                      <div className="mt-4 pt-4 border-t border-slate-100 bg-emerald-50/20 rounded-2xl p-4 border border-dashed border-emerald-200">
                        {(complaint.feedback || complaint.citizen_rating) ? (
                          <div>
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <span className="text-xxs font-bold text-emerald-800 uppercase tracking-wider">★ {t('ratingLabel')}</span>
                              <div className="flex gap-0.5">
                                {[...Array(5)].map((_, i) => {
                                  const rating = complaint.citizen_rating || (complaint.feedback ? complaint.feedback.rating : 0);
                                  return (
                                    <Star key={i} size={11} className={i < rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'} />
                                  );
                                })}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 font-medium">
                              "{complaint.citizen_feedback || (complaint.feedback ? complaint.feedback.comment : '')}"
                            </p>
                          </div>
                        ) : (
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 mb-1 font-display">{language === 'en' ? 'Grievance Resolved! Rate Our Performance:' : 'शिकायत का समाधान हुआ! हमारे काम को रेट करें:'}</h4>
                            <p className="text-xxs text-slate-500 mb-3">{t('feedbackDesc')}</p>
                            <button
                              type="button"
                              onClick={() => setFeedbackComplaintId(complaint.id)}
                              className="flex items-center gap-1 px-4 py-2 bg-emerald-600 text-white text-xxs font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-sm cursor-pointer"
                            >
                              <Star size={12} className="fill-white" /> {language === 'en' ? 'Give Resolution Feedback & Close Grievance' : 'समाधान पर प्रतिक्रिया दें और शिकायत बंद करें'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>

      {/* Feedback Modal */}
      {feedbackComplaintId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900 font-display">{t('rateResolution')}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{language === 'en' ? 'Your feedback is shared directly with administrative heads to improve municipal services.' : 'आपकी प्रतिक्रिया सीधे प्रशासनिक प्रमुखों के साथ साझा की जाती है।'}</p>
            
            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('ratingLabel')}</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1 text-slate-300 hover:text-amber-400 focus:outline-none transition-all cursor-pointer"
                    >
                      <Star size={24} className={star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('feedbackComment')}</label>
                <textarea
                  required
                  rows={3}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder={t('commentPlaceholder')}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFeedbackComplaintId(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xxs font-bold rounded-xl cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xxs font-bold rounded-xl cursor-pointer"
                >
                  {t('submitFeedback')}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
