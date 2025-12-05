export enum AnalysisType {
  FILE = 'FILE',
  LOG = 'LOG',
  SYMPTOM = 'SYMPTOM'
}

export enum ThreatLevel {
  SAFE = 'SAFE',
  SUSPICIOUS = 'SUSPICIOUS',
  MALICIOUS = 'MALICIOUS',
  UNKNOWN = 'UNKNOWN'
}

export enum AnalysisStatus {
  ACTIVE = 'ACTIVE',
  RESOLVED = 'RESOLVED',
  QUARANTINED = 'QUARANTINED',
  IGNORED = 'IGNORED'
}

export interface AnalysisResult {
  id: string;
  timestamp: number;
  type: AnalysisType;
  fileName?: string;
  threatLevel: ThreatLevel;
  score: number; // 0 to 100
  summary: string;
  details: string[];
  remediation: string[];
  status: AnalysisStatus;
  technicalData?: {
    detectedLanguages?: string[];
    signatures?: string[];
  };
}

export interface ActionLog {
  id: string;
  timestamp: number;
  threatId: string;
  threatName: string;
  action: 'RESOLVE' | 'QUARANTINE' | 'IGNORE' | 'DELETE' | 'PATCH';
  details: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: number;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  organization: string;
  avatarUrl?: string;
  lastLogin: number;
}