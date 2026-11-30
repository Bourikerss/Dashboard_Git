/** Requêtes GraphQL v4 — lecture seule, aucune mutation. */

const RATE_LIMIT = /* GraphQL */ `
  rateLimit {
    limit
    remaining
    resetAt
    cost
  }
`;

/** Derniers déploiements (GitHub Pages, Vercel, Netlify…) : on en tire l'adresse du site publié. */
const DEPLOYMENTS = /* GraphQL */ `
  homepageUrl
  deployments(last: 10) {
    nodes {
      environment
      latestStatus {
        state
        environmentUrl
      }
    }
  }
`;

const LANGUAGES = /* GraphQL */ `
  languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
    totalSize
    edges {
      size
      node {
        name
        color
      }
    }
  }
`;

export const REPOS_PAGE_SIZE = 50;

/**
 * Deux variantes de la même requête, avec une réponse de forme identique (alias `viewer`) :
 * - serveur : l'utilisateur du token, dépôts publics ET privés ;
 * - site statique : un utilisateur donné par son login, dépôts PUBLICS uniquement.
 */
function reposQuery(mode: "viewer" | "public"): string {
  const header =
    mode === "viewer"
      ? `query DashboardRepos($first: Int!, $after: String) {
    viewer {`
      : `query PublicRepos($login: String!, $first: Int!, $after: String) {
    viewer: user(login: $login) {`;
  const filters =
    mode === "viewer"
      ? `ownerAffiliations: [OWNER, ORGANIZATION_MEMBER]
        affiliations: [OWNER, ORGANIZATION_MEMBER]`
      : `ownerAffiliations: [OWNER, ORGANIZATION_MEMBER]
        privacy: PUBLIC`;
  return /* GraphQL */ `
  ${header}
      login
      repositories(
        first: $first
        after: $after
        ${filters}
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          name
          nameWithOwner
          url
          description
          ${DEPLOYMENTS}
          visibility
          isFork
          isArchived
          isEmpty
          stargazerCount
          forkCount
          pushedAt
          owner {
            __typename
            login
          }
          primaryLanguage {
            name
            color
          }
          repositoryTopics(first: 20) {
            nodes {
              topic {
                name
              }
            }
          }
          issues(states: OPEN) {
            totalCount
          }
          pullRequests(states: OPEN) {
            totalCount
          }
          ${LANGUAGES}
          defaultBranchRef {
            name
            target {
              __typename
              ... on Commit {
                statusCheckRollup {
                  state
                }
              }
            }
          }
        }
      }
    }
    ${RATE_LIMIT}
  }
`;
}

export const REPOS_QUERY = reposQuery("viewer");
export const PUBLIC_REPOS_QUERY = reposQuery("public");

function contributionsQuery(mode: "viewer" | "public"): string {
  const header =
    mode === "viewer"
      ? `query DashboardContributions {
    viewer {`
      : `query PublicContributions($login: String!) {
    viewer: user(login: $login) {`;
  return /* GraphQL */ `
  ${header}
      login
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
    }
    ${RATE_LIMIT}
  }
`;
}

export const CONTRIBUTIONS_QUERY = contributionsQuery("viewer");
export const PUBLIC_CONTRIBUTIONS_QUERY = contributionsQuery("public");

export const REPO_DETAIL_QUERY = /* GraphQL */ `
  query RepoDetail($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      name
      nameWithOwner
      url
      description
      ${DEPLOYMENTS}
      visibility
      isArchived
      isFork
      stargazerCount
      forkCount
      pushedAt
      owner {
        login
      }
      repositoryTopics(first: 20) {
        nodes {
          topic {
            name
          }
        }
      }
      ${LANGUAGES}
      issues(states: OPEN, first: 10, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          number
          title
          url
          createdAt
          author {
            login
          }
        }
      }
      pullRequests(states: OPEN, first: 10, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          number
          title
          url
          createdAt
          isDraft
          author {
            login
          }
        }
      }
      releases(first: 5, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          name
          tagName
          url
          publishedAt
          isPrerelease
          isDraft
        }
      }
      defaultBranchRef {
        name
        target {
          __typename
          ... on Commit {
            statusCheckRollup {
              state
            }
            history(first: 10) {
              nodes {
                oid
                abbreviatedOid
                messageHeadline
                committedDate
                url
                author {
                  name
                  user {
                    login
                  }
                }
              }
            }
          }
        }
      }
    }
    ${RATE_LIMIT}
  }
`;
