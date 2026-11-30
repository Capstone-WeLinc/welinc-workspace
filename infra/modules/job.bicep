// A manually started Container Apps job (spec 0008, Seed and bootstrap jobs). The image and the
// command are set on the job before a start (`az containerapp job update --image --command --args`,
// as deploy.yml and scripts/seed-demo.sh do); the template here carries the settings and secrets
// the job needs, and a stored command only for a job that does one thing (the group seed jobs).

param name string
param location string
param environmentId string
param image string
param settings object = {}

@secure()
param secretSettings object = {}

param registryServer string
param pullIdentityId string
param cpu string = '0.5'
param memory string = '1Gi'

@description('Seconds one run may take before it is stopped.')
param replicaTimeout int = 600

@description('The stored command, like [\'npm\', \'run\', \'seed\']. Empty keeps the image\'s own CMD and leaves out the field, so a migrate job takes its command from its deploy.')
param command array = []

@description('Also give the job a system assigned identity (the VRMS seed job uses it for Blob Storage).')
param systemIdentity bool = false

// An empty value is skipped: Container Apps refuses an empty secret, and the app treats a
// missing optional setting (GEMINI_API_KEY, a client key not sent yet) as off
var secretItems = filter(items(secretSettings), s => !empty(s.value))
var secretList = [for s in secretItems: {
  name: toLower(replace(s.key, '_', '-'))
  value: s.value
}]
var envPlain = [for s in items(settings): {
  name: s.key
  value: string(s.value)
}]
var envSecret = [for s in secretItems: {
  name: s.key
  secretRef: toLower(replace(s.key, '_', '-'))
}]

resource job 'Microsoft.App/jobs@2024-03-01' = {
  name: name
  location: location
  identity: {
    type: systemIdentity ? 'SystemAssigned,UserAssigned' : 'UserAssigned'
    userAssignedIdentities: {
      '${pullIdentityId}': {}
    }
  }
  properties: {
    environmentId: environmentId
    configuration: {
      triggerType: 'Manual'
      replicaTimeout: replicaTimeout
      replicaRetryLimit: 0
      manualTriggerConfig: {
        parallelism: 1
        replicaCompletionCount: 1
      }
      registries: [
        {
          server: registryServer
          identity: pullIdentityId
        }
      ]
      secrets: secretList
    }
    template: {
      containers: [
        union(
          {
            name: name
            image: image
            resources: {
              cpu: json(cpu)
              memory: memory
            }
            env: concat(envPlain, envSecret)
          },
          empty(command) ? {} : { command: command }
        )
      ]
    }
  }
}

output name string = job.name
output id string = job.id
output principalId string = systemIdentity ? job.identity.principalId : ''
