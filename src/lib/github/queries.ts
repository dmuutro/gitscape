export const LIST_REPOS = `query ($login: String!, $isFork: Boolean, $isArchived: Boolean, $after: String) {
  rateLimit { cost remaining resetAt }
  repositoryOwner(login: $login) { __typename }
  user(login: $login) {
    login name avatarUrl createdAt
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: $isFork, isArchived: $isArchived,
                 first: 100, after: $after, orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        id name description stargazerCount diskUsage pushedAt isFork isArchived
        primaryLanguage { name color }
      }
    }
  }
}`;

export const COMMIT_COUNTS = `query ($ids: [ID!]!) {
  rateLimit { cost remaining resetAt }
  nodes(ids: $ids) {
    ... on Repository {
      id
      defaultBranchRef { target { ... on Commit { history { totalCount } } } }
    }
  }
}`;
