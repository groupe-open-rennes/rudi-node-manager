export interface AppConf {
  appTag: string
  gitHash: string
  catalogPubUrl: string
  storagePubUrl: string
  consolePath: string
  frontPath: string
  backPath: string
  managerPath: string
  hostUrl: string
  portalConnected: boolean
  themeLabels: Record<string, string>
}
