/** Requêtes GraphQL v4 — lecture seule, aucune mutation. */

const RATE_LIMIT = /* GraphQL */ `
  rateLimit {
    limit
    remaining
    resetAt
    cost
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

export const REPOS_QUERY = /* GraphQL */ `
  query DashboardRepos($first: Int!, $after: String) {
    viewer {
      login
      repositories(
        first: $first
        after: $after
        ownerAffiliations: [OWNER, ORGANIZATION_MEMBER]
        affiliations: [OWNER, ORGANIZATION_MEMBER]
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

export const CONTRIBUTIONS_QUERY = /* GraphQL */ `
  query DashboardContributions {
    viewer {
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

export const REPO_DETAIL_QUERY = /* GraphQL */ `
  query RepoDetail($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      name
      nameWithOwner
      url
      description
      homepageUrl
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
