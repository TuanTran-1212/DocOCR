import { FIELDS_BY_TYPE } from '@/constants/fields';
import { CONFIDENCE_ORDER, TYPE_ORDER } from '@/constants/labels';
import type {
  ConfidenceLevel,
  DocumentItem,
  DocumentType,
  StatsFilters,
  StatsResponse,
} from '@/types';
import { getConfidenceLevel } from '@/utils/confidence';
import { isWithinDateRange } from '@/utils/date';
import { db, delay } from './mockDb';
import { requireAdmin } from './session';

const FIELD_KEYS = FIELDS_BY_TYPE.CongVan.map((field) => field.key);

type DocumentWithPrediction = DocumentItem & {
  predictedType: DocumentType;
};

function activeTypes(filters: StatsFilters): DocumentType[] {
  if (!filters.types.length) {
    return TYPE_ORDER;
  }

  return TYPE_ORDER.filter((type) => filters.types.includes(type));
}

function isTyped(document: DocumentItem): boolean {
  return document.status === 'Classified' || document.status === 'Confirmed';
}

function isManual(document: DocumentItem): boolean {
  return (
    document.fields.length > 0 &&
    document.fields.every((field) => field.source === 'Nhập tay')
  );
}

function hasPrediction(
  document: DocumentItem,
): document is DocumentWithPrediction {
  return (
    document.predictedType !== null && document.predictedType !== undefined
  );
}

function levelOf(document: DocumentItem): ConfidenceLevel {
  return getConfidenceLevel(document.confidence, db.settings);
}

export async function getStats(filters: StatsFilters): Promise<StatsResponse> {
  requireAdmin();
  await delay();

  const selectedTypes = filters.types;

  const documents = db.documents.filter((document) => {
    if (document.isDeleted) return false;
    if (!isWithinDateRange(document.uploadedAt, filters.from, filters.to)) {
      return false;
    }
    if (
      filters.uploaderId !== 'all' &&
      document.uploadedById !== Number(filters.uploaderId)
    ) {
      return false;
    }
    if (
      selectedTypes.length &&
      !selectedTypes.includes(document.documentType)
    ) {
      return false;
    }

    return true;
  });

  const typedDocuments = documents.filter(isTyped);
  const confirmedDocuments = documents.filter(
    (document) => document.status === 'Confirmed',
  );
  const predictedConfirmed = confirmedDocuments.filter(hasPrediction);
  const fieldDocuments = confirmedDocuments.filter(
    (document) => !isManual(document),
  );
  const types = activeTypes(filters);

  const accuracyCorrect = predictedConfirmed.filter(
    (document) => document.predictedType === document.documentType,
  ).length;
  const correctedFieldCount = fieldDocuments.reduce(
    (total, document) =>
      total +
      document.fields.filter((field) => field.value !== field.ocrValue).length,
    0,
  );
  const fieldCount = fieldDocuments.reduce(
    (total, document) => total + document.fields.length,
    0,
  );

  return {
    from: filters.from,
    to: filters.to,
    totalDocuments: documents.length,
    sampleSize: confirmedDocuments.length,
    accuracy: { correct: accuracyCorrect, total: predictedConfirmed.length },
    fieldCorrection: { corrected: correctedFieldCount, total: fieldCount },
    countByType: types.map((type) => ({
      type,
      count: typedDocuments.filter((document) => document.documentType === type)
        .length,
    })),
    accuracyByType: types.map((type) => {
      const byType = predictedConfirmed.filter(
        (document) => document.documentType === type,
      );

      return {
        type,
        correct: byType.filter(
          (document) => document.predictedType === document.documentType,
        ).length,
        total: byType.length,
      };
    }),
    correctionByField: FIELD_KEYS.map((field) => {
      const documentsWithField = fieldDocuments.filter((document) =>
        document.fields.some((item) => item.key === field),
      );

      return {
        field,
        corrected: documentsWithField.filter((document) =>
          document.fields.some(
            (item) => item.key === field && item.value !== item.ocrValue,
          ),
        ).length,
        total: documentsWithField.length,
      };
    }),
    confidenceLevels: CONFIDENCE_ORDER.map((level) => ({
      level,
      count: typedDocuments.filter((document) => levelOf(document) === level)
        .length,
    })),
  };
}
