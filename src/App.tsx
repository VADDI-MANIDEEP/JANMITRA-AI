import React, { useEffect, useState } from 'react';
import { 
  collection, getDocs, addDoc, updateDoc, doc, setDoc, query, orderBy 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { Complaint, AIReport, UserRole, LocationData, ComplaintStatus } from './types';
import RoleSelector from './components/RoleSelector';
import LandingGate from './components/LandingGate';
import CitizenDashboard from './components/CitizenDashboard';
import OfficialDashboard from './components/OfficialDashboard';
import RepresentativeDashboard from './components/RepresentativeDashboard';
import { AlertCircle, FileText, CheckCircle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [isGateUnlocked, setIsGateUnlocked] = useState(false);
  const [currentRole, setCurrentRole] = useState<UserRole>('citizen');
  const [userName, setUserName] = useState('Ramesh Kumar');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [reports, setReports] = useState<AIReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  // Sync persona details when switched
  const handleRoleChange = (role: UserRole) => {
    setCurrentRole(role);
    if (role === 'citizen') {
      setUserName('Ramesh Kumar');
    } else if (role === 'official') {
      setUserName('Sarah Jenkins (PWD)');
    } else {
      setUserName('MP Vikram Singh');
    }
  };

  const handleGateUnlock = (role: UserRole) => {
    handleRoleChange(role);
    setIsGateUnlocked(true);
  };

  const handleLockPortal = () => {
    setIsGateUnlocked(false);
  };

  // Seed default dataset for hackathon judges if database is empty on first boot
  const seedDefaultDatabase = async () => {
    const defaultComplaints: Partial<Complaint>[] = [
      {
        id: 'complaint_seed_1',
        citizenId: 'ramesh_kumar_uid',
        citizenName: 'Ramesh Kumar',
        title: 'Deep craters and potholes on main sector road',
        description: 'Large, dangerous potholes have developed on Sector 4 Outer Ring Road near the primary school crossroad. During rains, they fill up with water and are completely invisible, leading to multiple two-wheeler accidents. Needs immediate attention.',
        status: 'pending',
        imageUrl: 'https://images.unsplash.com/photo-1597950541172-1b1cb9fe51db?auto=format&fit=crop&w=600&q=80',
        location: {
          latitude: 28.6149,
          longitude: 77.2085,
          address: 'Sector 4 Outer Ring Rd, New Delhi, Ward 7'
        },
        createdAt: Date.now() - 86400000 * 3, // 3 days ago
        updatedAt: Date.now() - 86400000 * 3,
        department: 'Public Works Department (PWD)',
        priority: 'high',
        assigned_officer: '',
        representative_id: 'rep_vikram_uid',
        representative_status: 'pending',
        representative_remarks: '',
        completion_photo: '',
        completion_report: '',
        citizen_feedback: '',
        citizen_rating: 0,
        aiAnalysis: {
          summary: 'Critical pothole damage on Sector 4 Outer Ring Road, posing severe traffic hazard and risk of vehicle accidents.',
          category: 'Roads & Infrastructure',
          urgency: 8,
          departmentRecommendation: 'Public Works Department (PWD)',
          keywords: ['pothole', 'road-damage', 'accident-risk']
        }
      },
      {
        id: 'complaint_seed_2',
        citizenId: 'ramesh_kumar_uid',
        citizenName: 'Ramesh Kumar',
        title: 'Municipal waste overflow near Community Park',
        description: 'Sanitation containers have not been emptied in Ward 3 for the past 5 days. Garbage is overflowing onto the main sidewalk, attracting stray dogs and spreading a sickening stench across the public park.',
        status: 'assigned',
        imageUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80',
        location: {
          latitude: 28.6255,
          longitude: 77.2185,
          address: 'Block B, Sector 12 Park Road, Ward 3'
        },
        createdAt: Date.now() - 86400000 * 1, // 1 day ago
        updatedAt: Date.now() - 86400000 * 0.5,
        department: 'Municipal Sanitation & Waste Division',
        priority: 'medium',
        assigned_officer: 'Officer Sarah Jenkins',
        representative_id: 'rep_vikram_uid',
        representative_status: 'pending',
        representative_remarks: '',
        completion_photo: '',
        completion_report: '',
        citizen_feedback: '',
        citizen_rating: 0,
        aiAnalysis: {
          summary: 'Sidewalk garbage pileup near Ward 3 Community Park creating high-risk sanitation and health concern.',
          category: 'Sanitation & Waste',
          urgency: 6,
          departmentRecommendation: 'Municipal Sanitation & Waste Division',
          keywords: ['garbage', 'waste-accumulation', 'public-health']
        }
      },
      {
        id: 'complaint_seed_3',
        citizenId: 'ramesh_kumar_uid',
        citizenName: 'Ramesh Kumar',
        title: 'Drinking water pipeline leakage and flooding',
        description: 'Clean drinking water has been continuously spraying from a ruptured mains pipeline near Karol Bagh sector chowk. It has flooded the walking avenue and represents immense clean water waste.',
        status: 'resolved',
        imageUrl: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=600&q=80',
        location: {
          latitude: 28.6110,
          longitude: 77.2012,
          address: 'Karol Bagh Avenue 4, Ward 1'
        },
        createdAt: Date.now() - 86400000 * 5, // 5 days ago
        updatedAt: Date.now() - 86400000 * 0.1,
        department: 'Water Supply & Sewerage Board',
        priority: 'high',
        assigned_officer: 'Officer Sarah Jenkins',
        representative_id: 'rep_vikram_uid',
        representative_status: 'approved',
        representative_remarks: 'Great resolution, verified via community audit.',
        completion_photo: 'https://images.unsplash.com/photo-1542060748-10c28b629f6f?auto=format&fit=crop&w=600&q=80',
        completion_report: 'The leaking pipe has been completely replaced with industrial-grade high-density polyethylene pipeline and the road surface was repaved.',
        citizen_feedback: 'Quick and efficient pipeline replacement! Within 4 hours of filing, the engineering team arrived and fixed it. Extremely pleased!',
        citizen_rating: 5,
        aiAnalysis: {
          summary: 'Drinking water main burst in Karol Bagh Ward 1 causing major surface flooding and resource waste.',
          category: 'Water Supply',
          urgency: 7,
          departmentRecommendation: 'Water Supply & Sewerage Board',
          keywords: ['water-leakage', 'main-burst', 'flooding']
        },
        feedback: {
          rating: 5,
          comment: 'Quick and efficient pipeline replacement! Within 4 hours of filing, the engineering team arrived and fixed it. Extremely pleased!',
          createdAt: Date.now() - 86400000 * 0.1
        }
      }
    ];

    const defaultReport: AIReport = {
      id: 'report_seed_1',
      representativeId: 'rep_vikram_uid',
      title: 'Strategic Constituency Briefing Report (July 2026)',
      generatedAt: Date.now() - 86400000,
      content: `# CONSTITUENCY BRIEFING REPORT
**Prepared for:** Representative MP Vikram Singh
**Constituency:** Dwarka Smart Constituency
**Date:** July 5, 2026

## Executive Summary
JANMITRA platform has registered multiple community grievances this week. Out of all submissions, 33% are already resolved, with on-site works actively addressing the remaining concerns. Our digital response time is currently meeting targets.

## Key Priority Areas
1. **Infrastructure Risks (Roads & Infrastructure):** Action is heavily required for the potholes and main ring road deterioration. The average urgency rating is high (8.0/10).
2. **Environmental Hygiene:** Municipal waste backlog resolved in Ward 1, but accumulation concerns remain near Ward 3 Community Park.
3. **Resource Wastage:** Water pipeline leakage on Karol Bagh Avenue has been resolved successfully by the Water Board.

## Strategic Recommendations
* **Budget Shift:** Allocate standard localized development funds directly to PWD for road patching.
* **Sanitation Shift:** Mobilize the Municipal Sanitation & Waste Division to schedule daily morning garbage collections in Ward 3.
* **System Check:** Instruct ward supervisors to perform periodic night audits of safety lighting systems.
`
    };

    // Seed Complaints to Firestore
    try {
      for (const c of defaultComplaints) {
        await setDoc(doc(db, 'complaints', c.id!), c);
      }

      // Seed Report to Firestore
      await setDoc(doc(db, 'reports', defaultReport.id), defaultReport);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'complaints/reports');
    }
  };

  // Load complaints and reports data from Firestore on mount
  const loadData = async () => {
    setIsInitializing(true);
    
    // 1. First, load from localStorage if exists to provide instant access and fallback
    let localComplaints: Complaint[] = [];
    let localReports: AIReport[] = [];
    
    try {
      const storedComplaints = localStorage.getItem('janmitra_complaints');
      if (storedComplaints) {
        localComplaints = JSON.parse(storedComplaints);
      }
      
      const storedReports = localStorage.getItem('janmitra_reports');
      if (storedReports) {
        localReports = JSON.parse(storedReports);
      }
    } catch (e) {
      console.error('Error reading localStorage baseline:', e);
    }
    
    // If local storage is empty, initialize with default seed datasets
    if (localComplaints.length === 0) {
      localComplaints = [
        {
          id: 'complaint_seed_1',
          citizenId: 'ramesh_kumar_uid',
          citizenName: 'Ramesh Kumar',
          title: 'Deep craters and potholes on main sector road',
          description: 'Large, dangerous potholes have developed on Sector 4 Outer Ring Road near the primary school crossroad. During rains, they fill up with water and are completely invisible, leading to multiple two-wheeler accidents. Needs immediate attention.',
          status: 'pending',
          imageUrl: 'https://images.unsplash.com/photo-1597950541172-1b1cb9fe51db?auto=format&fit=crop&w=600&q=80',
          location: {
            latitude: 28.6149,
            longitude: 77.2085,
            address: 'Sector 4 Outer Ring Rd, New Delhi, Ward 7'
          },
          createdAt: Date.now() - 86400000 * 3, // 3 days ago
          updatedAt: Date.now() - 86400000 * 3,
          department: 'Public Works Department (PWD)',
          priority: 'high',
          assigned_officer: '',
          representative_id: 'rep_vikram_uid',
          representative_status: 'pending',
          representative_remarks: '',
          completion_photo: '',
          completion_report: '',
          citizen_feedback: '',
          citizen_rating: 0,
          aiAnalysis: {
            summary: 'Critical pothole damage on Sector 4 Outer Ring Road, posing severe traffic hazard and risk of vehicle accidents.',
            category: 'Roads & Infrastructure',
            urgency: 8,
            departmentRecommendation: 'Public Works Department (PWD)',
            keywords: ['pothole', 'road-damage', 'accident-risk']
          }
        },
        {
          id: 'complaint_seed_2',
          citizenId: 'ramesh_kumar_uid',
          citizenName: 'Ramesh Kumar',
          title: 'Municipal waste overflow near Community Park',
          description: 'Sanitation containers have not been emptied in Ward 3 for the past 5 days. Garbage is overflowing onto the main sidewalk, attracting stray dogs and spreading a sickening stench across the public park.',
          status: 'assigned',
          imageUrl: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80',
          location: {
            latitude: 28.6255,
            longitude: 77.2185,
            address: 'Block B, Sector 12 Park Road, Ward 3'
          },
          createdAt: Date.now() - 86400000 * 1, // 1 day ago
          updatedAt: Date.now() - 86400000 * 0.5,
          department: 'Municipal Sanitation & Waste Division',
          priority: 'medium',
          assigned_officer: 'Officer Sarah Jenkins',
          representative_id: 'rep_vikram_uid',
          representative_status: 'pending',
          representative_remarks: '',
          completion_photo: '',
          completion_report: '',
          citizen_feedback: '',
          citizen_rating: 0,
          aiAnalysis: {
            summary: 'Sidewalk garbage pileup near Ward 3 Community Park creating high-risk sanitation and health concern.',
            category: 'Sanitation & Waste',
            urgency: 6,
            departmentRecommendation: 'Municipal Sanitation & Waste Division',
            keywords: ['garbage', 'waste-accumulation', 'public-health']
          }
        },
        {
          id: 'complaint_seed_3',
          citizenId: 'ramesh_kumar_uid',
          citizenName: 'Ramesh Kumar',
          title: 'Drinking water pipeline leakage and flooding',
          description: 'Clean drinking water has been continuously spraying from a ruptured mains pipeline near Karol Bagh sector chowk. It has flooded the walking avenue and represents immense clean water waste.',
          status: 'resolved',
          imageUrl: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=600&q=80',
          location: {
            latitude: 28.6110,
            longitude: 77.2012,
            address: 'Karol Bagh Avenue 4, Ward 1'
          },
          createdAt: Date.now() - 86400000 * 5, // 5 days ago
          updatedAt: Date.now() - 86400000 * 0.1,
          department: 'Water Supply & Sewerage Board',
          priority: 'high',
          assigned_officer: 'Officer Sarah Jenkins',
          representative_id: 'rep_vikram_uid',
          representative_status: 'approved',
          representative_remarks: 'Great resolution, verified via community audit.',
          completion_photo: 'https://images.unsplash.com/photo-1542060748-10c28b629f6f?auto=format&fit=crop&w=600&q=80',
          completion_report: 'The leaking pipe has been completely replaced with industrial-grade high-density polyethylene pipeline and the road surface was repaved.',
          citizen_feedback: 'Quick and efficient pipeline replacement! Within 4 hours of filing, the engineering team arrived and fixed it. Extremely pleased!',
          citizen_rating: 5,
          aiAnalysis: {
            summary: 'Drinking water main burst in Karol Bagh Ward 1 causing major surface flooding and resource waste.',
            category: 'Water Supply',
            urgency: 7,
            departmentRecommendation: 'Water Supply & Sewerage Board',
            keywords: ['water-leakage', 'main-burst', 'flooding']
          }
        }
      ];
    }
    
    if (localReports.length === 0) {
      localReports = [
        {
          id: 'report_seed_1',
          representativeId: 'rep_vikram_uid',
          title: 'Strategic Constituency Briefing Report (July 2026)',
          generatedAt: Date.now() - 86400000,
          content: `# CONSTITUENCY BRIEFING REPORT\n**Prepared for:** Representative MP Vikram Singh\n**Constituency:** Dwarka Smart Constituency\n**Date:** July 5, 2026\n\n## Executive Summary\nJANMITRA platform has registered multiple community grievances this week. Out of all submissions, 33% are already resolved, with on-site works actively addressing the remaining concerns. Our digital response time is currently meeting targets.\n\n## Key Priority Areas\n1. **Infrastructure Risks (Roads & Infrastructure):** Action is heavily required for the potholes and main ring road deterioration. The average urgency rating is high (8.0/10).\n2. **Environmental Hygiene:** Municipal waste backlog resolved in Ward 1, but accumulation concerns remain near Ward 3 Community Park.\n3. **Resource Wastage:** Water pipeline leakage on Karol Bagh Avenue has been resolved successfully by the Water Board.\n\n## Strategic Recommendations\n* **Budget Shift:** Allocate standard localized development funds directly to PWD for road patching.\n* **Sanitation Shift:** Mobilize the Municipal Sanitation & Waste Division to schedule daily morning garbage collections in Ward 3.\n* **System Check:** Instruct ward supervisors to perform periodic night audits of safety lighting systems.\n`
        }
      ];
    }
    
    // Set immediate state baseline and sync back to local storage
    setComplaints(localComplaints);
    setReports(localReports);
    localStorage.setItem('janmitra_complaints', JSON.stringify(localComplaints));
    localStorage.setItem('janmitra_reports', JSON.stringify(localReports));
    
    // 2. Now gracefully attempt to sync and load from Firestore
    try {
      const complaintsQuery = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
      const reportsQuery = query(collection(db, 'reports'), orderBy('generatedAt', 'desc'));

      let loadedComplaints: Complaint[] = [];
      let loadedReports: AIReport[] = [];

      try {
        const complaintsSnap = await getDocs(complaintsQuery);
        complaintsSnap.forEach((docSnap) => {
          loadedComplaints.push({ id: docSnap.id, ...docSnap.data() } as Complaint);
        });
      } catch (err) {
        console.warn('Firestore complaints list fetch bypassed:', err);
      }

      try {
        const reportsSnap = await getDocs(reportsQuery);
        reportsSnap.forEach((docSnap) => {
          loadedReports.push({ id: docSnap.id, ...docSnap.data() } as AIReport);
        });
      } catch (err) {
        console.warn('Firestore reports list fetch bypassed:', err);
      }

      // Overwrite local state if Firestore successfully loaded data
      if (loadedComplaints.length > 0) {
        // Merge Firestore and any local unsynced edits
        const firestoreIds = new Set(loadedComplaints.map(c => c.id));
        const localOnly = localComplaints.filter(c => !firestoreIds.has(c.id));
        const mergedComplaints = [...loadedComplaints, ...localOnly];
        mergedComplaints.sort((a, b) => b.createdAt - a.createdAt);

        setComplaints(mergedComplaints);
        localStorage.setItem('janmitra_complaints', JSON.stringify(mergedComplaints));

        if (loadedReports.length > 0) {
          const reportIds = new Set(loadedReports.map(r => r.id));
          const localOnlyReports = localReports.filter(r => !reportIds.has(r.id));
          const mergedReports = [...loadedReports, ...localOnlyReports];
          mergedReports.sort((a, b) => b.generatedAt - a.generatedAt);
          
          setReports(mergedReports);
          localStorage.setItem('janmitra_reports', JSON.stringify(mergedReports));
        }
      } else {
        // If Firestore is empty (first real boot), seed Firestore
        await seedDefaultDatabase();
      }
    } catch (error) {
      console.warn('Firestore unavailable, operating in local offline mode:', error);
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const mapUrgencyToPriority = (urgency?: number): 'low' | 'medium' | 'high' => {
    if (!urgency) return 'medium';
    if (urgency >= 7) return 'high';
    if (urgency >= 4) return 'medium';
    return 'low';
  };

  // Handle new complaint submissions (proxied to Gemini server-side first)
  const handleSubmitComplaint = async (complaintData: {
    title: string;
    description: string;
    location: LocationData;
    imageBase64?: string;
    isAudio?: boolean;
    originalTranscription?: string;
    detectedLanguage?: string;
  }) => {
    try {
      setIsLoading(true);

      // Call server-side API to analyze the complaint with Gemini
      let aiAnalysis = null;
      try {
        const response = await fetch('/api/analyze-complaint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: complaintData.title,
            description: complaintData.description,
            imageBase64: complaintData.imageBase64,
            isAudio: complaintData.isAudio
          })
        });

        if (response.ok) {
          aiAnalysis = await response.json();
        }
      } catch (err) {
        console.warn('Failed to analyze complaint using Gemini, using fallback:', err);
      }

      if (!aiAnalysis) {
        aiAnalysis = {
          summary: `Summary of grievance: "${complaintData.title}".`,
          category: 'General',
          urgency: 4,
          departmentRecommendation: 'General Administration Department',
          keywords: ['complaint']
        };
      }

      const tempId = 'complaint_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

      // Create rich complaint record to write to LocalStorage & Firestore
      const newComplaint: Complaint = {
        id: tempId,
        citizenId: 'ramesh_kumar_uid', // Standard citizen UID for demo
        citizenName: 'Ramesh Kumar',
        title: complaintData.title,
        description: complaintData.description,
        status: 'pending',
        location: complaintData.location,
        imageUrl: complaintData.imageBase64 || '',
        isAudio: complaintData.isAudio || false,
        originalTranscription: complaintData.originalTranscription || '',
        detectedLanguage: complaintData.detectedLanguage || '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        aiAnalysis,
        
        // Root fields matching database schema
        department: aiAnalysis?.departmentRecommendation || 'General Administration Department',
        priority: mapUrgencyToPriority(aiAnalysis?.urgency),
        assigned_officer: '',
        representative_id: 'rep_vikram_uid',
        representative_status: 'pending',
        representative_remarks: '',
        completion_photo: '',
        completion_report: '',
        citizen_feedback: '',
        citizen_rating: 0
      };

      // 1. Save locally first for instant UI response and resilient tracking
      const updatedComplaints = [newComplaint, ...complaints];
      setComplaints(updatedComplaints);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updatedComplaints));

      // 2. Add document to Firestore in background
      try {
        await setDoc(doc(db, 'complaints', tempId), newComplaint);
      } catch (error) {
        console.warn('Firestore write failed, but complaint was safely stored in LocalStorage:', error);
      }
      
    } catch (error) {
      console.error('Error submitting grievance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Human-in-the-loop: Official progress timeline status
  const handleUpdateComplaintStatus = async (complaintId: string, status: ComplaintStatus) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return { ...c, status, updatedAt: Date.now() };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          status,
          updatedAt: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error updating complaint status:', error);
    }
  };

  // Official workflow: Assign an officer to work
  const handleAssignOfficer = async (complaintId: string, officerName: string) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return { ...c, status: 'assigned' as ComplaintStatus, assigned_officer: officerName, updatedAt: Date.now() };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          status: 'assigned',
          assigned_officer: officerName,
          updatedAt: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error assigning officer:', error);
    }
  };

  // Official workflow: Complete on-site work and attach evidence
  const handleCompleteWork = async (complaintId: string, completionPhoto: string, completionReport: string) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return {
            ...c,
            status: 'resolved_pending_approval' as ComplaintStatus,
            completion_photo: completionPhoto,
            completion_report: completionReport,
            representative_status: 'pending',
            updatedAt: Date.now()
          };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          status: 'resolved_pending_approval',
          completion_photo: completionPhoto,
          completion_report: completionReport,
          representative_status: 'pending',
          updatedAt: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error completing work:', error);
    }
  };

  // Representative workflow: Approve or Reject the completed work
  const handleRepresentativeApprove = async (complaintId: string, remarks: string, isApproved: boolean) => {
    try {
      const repStatus = isApproved ? 'approved' : 'rejected';

      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return {
            ...c,
            representative_status: repStatus,
            representative_remarks: remarks,
            updatedAt: Date.now()
          };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          representative_status: repStatus,
          representative_remarks: remarks,
          updatedAt: Date.now()
        });

        // Register in representative_approval collection (as detailed in DB schema)
        await addDoc(collection(db, 'representative_approval'), {
          complaint_id: complaintId,
          representative_id: 'rep_vikram_uid',
          status: repStatus,
          remarks,
          approved_at: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error submitting representative approval:', error);
    }
  };

  // Official workflow: Verification and final status update to Resolved
  const handleOfficerVerifyResolve = async (complaintId: string) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return { ...c, status: 'resolved' as ComplaintStatus, updatedAt: Date.now() };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          status: 'resolved',
          updatedAt: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error marking complaint as verified & resolved:', error);
    }
  };

  // Citizen workflow: Rate the service, submit feedback and close the grievance
  const handleCitizenRateAndClose = async (complaintId: string, rating: number, feedbackComment: string) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return {
            ...c,
            status: 'closed' as ComplaintStatus,
            citizen_rating: rating,
            citizen_feedback: feedbackComment,
            feedback: {
              rating,
              comment: feedbackComment,
              createdAt: Date.now()
            },
            updatedAt: Date.now()
          };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          status: 'closed',
          citizen_rating: rating,
          citizen_feedback: feedbackComment,
          feedback: {
            rating,
            comment: feedbackComment,
            createdAt: Date.now()
          },
          updatedAt: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error closing complaint with feedback:', error);
    }
  };

  // Human-in-the-loop: Reassign department
  const handleReassignDepartment = async (complaintId: string, department: string) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return {
            ...c,
            department: department,
            aiAnalysis: c.aiAnalysis ? { ...c.aiAnalysis, departmentRecommendation: department } : undefined,
            updatedAt: Date.now()
          };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          department: department,
          'aiAnalysis.departmentRecommendation': department,
          updatedAt: Date.now()
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error reassigning department:', error);
    }
  };

  // Citizen Feedback Loop
  const handleAddFeedback = async (complaintId: string, rating: number, comment: string) => {
    try {
      // 1. Update state immediately
      const updated = complaints.map(c => {
        if (c.id === complaintId) {
          return {
            ...c,
            feedback: {
              rating,
              comment,
              createdAt: Date.now()
            }
          };
        }
        return c;
      });
      setComplaints(updated);
      localStorage.setItem('janmitra_complaints', JSON.stringify(updated));

      // 2. Async sync to Firestore
      try {
        const complaintRef = doc(db, 'complaints', complaintId);
        await updateDoc(complaintRef, {
          feedback: {
            rating,
            comment,
            createdAt: Date.now()
          }
        });
      } catch (error) {
        console.warn('Firestore update failed, saved to LocalStorage:', error);
      }
    } catch (error) {
      console.error('Error adding feedback:', error);
    }
  };

  // Representative: Generate Strategic Constituency Brief Report (calls Gemini server-side)
  const handleGenerateReport = async (representativeName: string, constituencyName: string) => {
    try {
      setIsLoading(true);

      // Construct stats snapshot to pass to Gemini
      const statsSnapshot = {
        total: complaints.length,
        pending: complaints.filter(c => c.status === 'pending').length,
        assigned: complaints.filter(c => c.status === 'assigned').length,
        inProgress: complaints.filter(c => c.status === 'in_progress').length,
        resolved: complaints.filter(c => c.status === 'resolved').length,
        averageUrgency: complaints.length > 0 ? parseFloat((complaints.reduce((acc, c) => acc + (c.aiAnalysis?.urgency || 4), 0) / complaints.length).toFixed(1)) : 0,
        topIssueCategory: 'Roads & Infrastructure',
        departmentWorkload: complaints.reduce((acc: any, c) => {
          const dept = c.aiAnalysis?.departmentRecommendation || 'General';
          acc[dept] = (acc[dept] || 0) + 1;
          return acc;
        }, {})
      };

      let reportContent = '';
      try {
        const response = await fetch('/api/generate-briefing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            statsSnapshot,
            representativeName,
            constituencyName
          })
        });

        if (response.ok) {
          const data = await response.json();
          reportContent = data.report;
        }
      } catch (err) {
        console.warn('Failed to generate briefing document online, using fallback template:', err);
      }

      if (!reportContent) {
        reportContent = `# CONSTITUENCY BRIEFING REPORT (Local Backup)\n**Prepared for:** Representative ${representativeName || 'Officer'}\n**Constituency:** ${constituencyName || 'Ward District'}\n**Date:** ${new Date().toLocaleDateString()}\n\n## Executive Summary\nJanMitra platform has registered multiple grievances this month. The overall resolution rate is approximately ${complaints.length > 0 ? Math.round((complaints.filter(c => c.status === 'resolved').length / complaints.length) * 100) : 0}%.\n\n## Key Priority Areas\n1. **Infrastructure Risks (Roads & Infrastructure):** Action required for street lights and road hazards.\n2. **Hygiene & Public Health:** Sanitation and waste clearance backlogs require an immediate sanitation drive.\n3. **Utility Delivery:** Water leakage resolved in two main hubs, but supply pressure issues remain.\n\n## Recommendations\n- Mandate a weekly review meeting with the Municipal Sanitation & Waste Division.\n- Allocate localized development funds to major road repairs.\n`;
      }

      const tempReportId = 'report_' + Date.now();
      const newReport: AIReport = {
        id: tempReportId,
        representativeId: 'rep_vikram_uid',
        title: `Constituency Intelligence Briefing (${new Date().toLocaleDateString()})`,
        generatedAt: Date.now(),
        content: reportContent
      };

      // 1. Immediately update local state & localStorage
      const updatedReports = [newReport, ...reports];
      setReports(updatedReports);
      localStorage.setItem('janmitra_reports', JSON.stringify(updatedReports));

      // 2. Add to Firestore in background
      try {
        await setDoc(doc(db, 'reports', tempReportId), newReport);
      } catch (error) {
        console.warn('Firestore write failed, but report saved in LocalStorage:', error);
      }

    } catch (error) {
      console.error('Error generating governance briefing report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isGateUnlocked) {
    return <LandingGate onUnlock={handleGateUnlock} />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row text-slate-900 font-sans">
      {/* Sidebar Navigation */}
      <RoleSelector 
        currentRole={currentRole} 
        onRoleChange={handleRoleChange} 
        userName={userName} 
        onLockPortal={handleLockPortal}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Tricolor Horizontal Ribbon */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF9933] via-white to-[#138808] flex-shrink-0 shadow-xs z-20" />

        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-6 sm:px-8 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-xs font-black text-slate-700 tracking-wider font-display flex items-center gap-2">
              <span className="bg-slate-100 border border-slate-300 text-slate-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded">NIC</span>
              DWARKA SMART CONSTITUENCY • GOVT. OF INDIA
            </span>
            <div className="hidden lg:block h-4 w-px bg-slate-200"></div>
            <div className="hidden lg:flex items-center gap-2 text-emerald-800 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-pulse"></span>
              <span className="text-[9px] font-extrabold font-mono uppercase tracking-wider">Live Grievance Node Active</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-900">{userName}</p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                {currentRole === 'citizen' ? 'Citizen Public Access' : currentRole === 'official' ? 'PWD Dept Administrator' : 'MP Office Access'}
              </p>
            </div>
            
            {/* Dynamic avatar badge styled matching the selected role (Saffron, Green, Royal Blue) */}
            <div className={`w-10 h-10 border rounded-full flex items-center justify-center font-bold font-display shadow-xs ${
              currentRole === 'citizen' 
                ? 'bg-orange-50 border-orange-200 text-[#FF671F]' 
                : currentRole === 'official' 
                ? 'bg-emerald-50 border-emerald-200 text-[#138808]' 
                : 'bg-blue-50 border-blue-200 text-[#000080]'
            }`}>
              {userName.substring(0, 2)}
            </div>
          </div>
        </header>

        {isInitializing ? (
          <div className="flex-1 flex flex-col items-center justify-center py-24 text-slate-400">
            <RefreshCw size={36} className="animate-spin text-[#000080] mb-3" />
            <h3 className="text-sm font-bold text-slate-800 font-display">Establishing Secure NIC Database Link</h3>
            <p className="text-xxs text-slate-500 mt-1">Authorized access check & synchronized loading of Dwarka Smart logs...</p>
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentRole}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full"
              >
                {/* Render Active View Dashboard dynamically based on role */}
                {currentRole === 'citizen' && (
                  <CitizenDashboard 
                    complaints={complaints} 
                    onSubmitComplaint={handleSubmitComplaint} 
                    onAddFeedback={handleCitizenRateAndClose}
                    isLoading={isLoading} 
                  />
                )}

                {currentRole === 'official' && (
                  <OfficialDashboard 
                    complaints={complaints} 
                    onUpdateComplaintStatus={handleUpdateComplaintStatus} 
                    onAssignOfficer={handleAssignOfficer}
                    onCompleteWork={handleCompleteWork}
                    onOfficerVerifyResolve={handleOfficerVerifyResolve}
                    onReassignDepartment={handleReassignDepartment} 
                    isLoading={isLoading} 
                  />
                )}

                {currentRole === 'representative' && (
                  <RepresentativeDashboard 
                    complaints={complaints} 
                    reports={reports} 
                    onGenerateReport={handleGenerateReport} 
                    onRepresentativeApprove={handleRepresentativeApprove}
                    isLoading={isLoading} 
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        )}

        {/* Modern Government footer */}
        <footer className="bg-slate-50 border-t border-slate-200 py-3.5 text-center text-[9px] text-slate-500 font-bold uppercase tracking-widest flex-shrink-0 flex flex-wrap items-center justify-center gap-1.5 md:gap-3 px-4">
          <span>Ministry of Electronics, Information Technology & Public Grievances</span>
          <span className="text-slate-300 hidden md:inline">•</span>
          <span className="text-[#000080] font-extrabold">National Informatics Centre (NIC)</span>
          <span className="text-slate-300 hidden md:inline">•</span>
          <span>Digital India Smart Triage Engine</span>
        </footer>
      </div>
    </div>
  );

}
