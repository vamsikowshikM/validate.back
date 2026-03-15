import type { SearchResult } from '@/types/validation';

/**
 * Mock implementation of a market search feature.
 * In a real application, this would call a SERP API like Google Programmable Search, Bing, or Tavily.
 *
 * @param query The search query generated from the idea
 * @returns An array of mock search results
 */
export async function runSearch(query: string): Promise<SearchResult[]> {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 800));

  // Placeholder static data representing common startup competitors
  return [
    {
      title: 'Stripe - Financial Infrastructure for the Internet',
      url: 'https://stripe.com',
      snippet: 'Stripe is an Irish-American financial services and software as a service company. It primarily offers payment processing software and application programming interfaces.',
    },
    {
      title: 'Shopify - Anyone, anywhere, can start a business',
      url: 'https://www.shopify.com',
      snippet: 'Discover why millions of entrepreneurs chose Shopify to build their business. Create an ecommerce website backed by powerful tools.',
    },
    {
      title: 'Airbnb - Vacation Rentals, Cabins, Beach Houses',
      url: 'https://www.airbnb.com',
      snippet: 'Find vacation rentals, cabins, beach houses, unique homes and experiences around the world - all made possible by hosts on Airbnb.',
    },
    {
      title: 'Notion - One workspace. Every team.',
      url: 'https://www.notion.so',
      snippet: 'A new tool that blends your everyday work apps into one. It is the all-in-one workspace for you and your team.',
    },
    {
      title: 'Linear - A better way to build products',
      url: 'https://linear.app',
      snippet: 'Linear is a purpose-built tool for planning and building products. Streamline issues, projects, and product roadmaps.',
    },
  ];
}
