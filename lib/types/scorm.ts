export type SCORMVersion = '1.2' | '2004'
export type SCORMStatus = 'not attempted' | 'incomplete' | 'completed' | 'passed' | 'failed' | 'browsed'

export interface SCORMPackageRead {
  id: number
  title_ru: string
  title_tj: string
  description_ru: string | null
  description_tj: string | null
  package_version: string | null
  entry_point: string | null
  original_filename: string
  file_size: number
  status: string
  error_message: string | null
  created_at: string
  updated_at: string
}

export interface SCORMPackageDetail extends SCORMPackageRead {
  manifest: SCORMManifestParsed | null
  modulesUsing: number
  totalLearners: number
  averageScore: number | null
  completionRate: number | null
  storageKey: string | null
  tags: string[] | null
}

export interface SCORMPackageUpdate {
  title_ru?: string
  title_tj?: string
  description_ru?: string
  description_tj?: string
  tags?: string[]
}

export interface SCORMManifestParsed {
  identifier: string
  version: SCORMVersion
  title: string | null
  description: string | null
  defaultOrganization: string | null
  organizations: SCORMOrganization[]
  resources: SCORMResource[]
  entryPoint: string | null
  filesCount: number
  totalSizeBytes: number
  hasSequencing: boolean
}

export interface SCORMOrganization {
  identifier: string
  title: string
  items: SCORMItem[]
}

export interface SCORMItem {
  identifier: string
  title: string
  identifierref: string | null
  launchData: string | null
  children: SCORMItem[]
}

export interface SCORMResource {
  identifier: string
  type: string | null
  href: string | null
  scormType: string | null
  files: string[]
}

export interface SCORMValidationResult {
  isValid: boolean
  versionDetected: SCORMVersion | null
  errors: string[]
  warnings: string[]
  hasManifest: boolean
  hasEntryPoint: boolean
  scoCount: number
  assetCount: number
  filesCount: number
  totalSizeBytes: number
}

export interface SCORMExportResponse {
  downloadUrl: string
  filename: string
  fileSize: number
  expiresAt: string
}
