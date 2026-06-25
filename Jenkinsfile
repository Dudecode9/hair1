pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    skipDefaultCheckout(true)
    buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '10'))
  }

  environment {
    BASE_URL = 'http://localhost'
    ADMIN_EMAIL = 'admin@gmail.com'
    ADMIN_PASSWORD = 'adR!8812'
    DIRECTOR_EMAIL = 'director@gmail.com'
    DIRECTOR_PASSWORD = 'diR!8812'
    COMPOSE_PROJECT_NAME = "ahelpdesk_ci_${BUILD_NUMBER}"
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'cp .env.example .env'
      }
    }

    stage('Install Dependencies') {
      parallel {
        stage('Frontend npm ci') {
          steps {
            dir('frontend') {
              sh 'npm ci'
            }
          }
        }
        stage('Backend npm ci') {
          steps {
            dir('backend') {
              sh 'npm ci'
            }
          }
        }
      }
    }

    stage('Static Checks') {
      parallel {
        stage('Backend Syntax and Test Script') {
          steps {
            dir('backend') {
              sh 'npm test'
            }
          }
        }
        stage('Frontend Production Build') {
          steps {
            dir('frontend') {
              sh 'npm run build'
            }
          }
        }
      }
    }

    stage('Docker Build') {
      steps {
        sh 'docker compose -f docker-compose.yml build'
      }
    }

    stage('Start Test Stack') {
      steps {
        sh 'docker compose down -v --remove-orphans || true'
        sh 'docker compose up --build -d'
        sh 'docker compose ps'
      }
    }

    stage('Bootstrap Accounts') {
      steps {
        sh 'docker compose exec -T backend npm run create:admin'
        sh 'docker compose exec -T backend npm run create:director'
      }
    }

    stage('Health Smoke') {
      steps {
        sh 'chmod +x scripts/*.sh'
        sh './scripts/smoke-check.sh "$BASE_URL"'
      }
    }

    stage('Auth Smoke') {
      steps {
        sh './scripts/auth-smoke-check.sh "$BASE_URL"'
      }
    }

    stage('Business Smoke') {
      steps {
        sh './scripts/director-feature-smoke.sh "$BASE_URL"'
      }
    }
  }

  post {
    always {
      sh 'mkdir -p ci-artifacts'
      sh 'docker compose logs --tail=200 > ci-artifacts/docker-compose.log 2>&1 || true'
      sh 'cp -r frontend/dist ci-artifacts/frontend-dist || true'
      sh 'find db/backups -maxdepth 1 -type f -name "*.json" -print -exec cp {} ci-artifacts/ \\; || true'
      archiveArtifacts artifacts: 'ci-artifacts/**', allowEmptyArchive: true
      sh 'docker compose down -v --remove-orphans || true'
      sh 'rm -f .env .*.cookies || true'
    }
  }
}
