export type ComplianceStatus = 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';

export interface ComplianceAsset {
    id: string;
    name: string;
    regulation: 'DGUV_V3' | 'UVV_DGUV_70' | 'ESTG_48B';
    expiryDate: string; // ISO YYYY-MM-DD
}

export function evaluateComplianceStatus(expiryDate: string): ComplianceStatus {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysRemaining = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysRemaining < 0) return 'EXPIRED';          // Red Alert: Immediate liability
    if (daysRemaining <= 30) return 'EXPIRING_SOON';  // Yellow Warning: 30-day renewal window
    return 'VALID';                                   // Green: Compliant & auditready
}