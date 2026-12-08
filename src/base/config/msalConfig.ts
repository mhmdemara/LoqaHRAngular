

// export const msalConfig: Configuration = {
//   auth: {
//     clientId: `${AzureConfig.ClientId}`,
//     authority: `https://login.microsoftonline.com/${AzureConfig.TenantId}`,
//     redirectUri: 'http://localhost:5500',
//   },
//   cache: {
//     cacheLocation: 'localStorage',
//     storeAuthStateInCookie: true,
//   },
// };

import { Configuration, LogLevel } from "@azure/msal-browser";
import { AzureConfig } from "./AzureConfig";
import { BaseURL } from "./BaseURL";

export const msalConfig: Configuration = {
  auth: {
    clientId: `${AzureConfig.ClientId}`,
    authority: `${AzureConfig.Instance}/${AzureConfig.TenantId}`,
    redirectUri: `${BaseURL}/receive` // Match your registered redirect URI
  },
  cache: {
    cacheLocation: 'localStorage',
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      logLevel: LogLevel.Info,
      loggerCallback: (level, message, containsPii) => {
        if (!containsPii) {
        }
      },
    },
  },
};

export const protectedResources = {
  api: {
    endpoint: 'https://localhost:5001/api',
    scopes: [`api://${AzureConfig.ClientId}/access_as_user`],
  },
};
