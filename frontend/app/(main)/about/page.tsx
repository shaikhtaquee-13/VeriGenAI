
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export default function AboutPage() {
  const techStack = [
    'Next.js 16',
    'React',
    'TypeScript',
    'Tailwind CSS',
    'shadcn/ui',
    'Axios',
    'Recharts',
    'Python',
    'FastAPI',
    'MySQL',
  ]

  const workflow = [
    {
      title: 'Query',
      description: 'User submits a question for verification.',
    },
    {
      title: 'Generation',
      description: 'The backend generates an AI response.',
    },
    {
      title: 'Retrieval',
      description: 'Relevant information is retrieved from the knowledge base.',
    },
    {
      title: 'Verification',
      description: 'Individual claims are evaluated against retrieved information.',
    },
    {
      title: 'Analysis',
      description: 'Confidence scores, claim results, and sources are returned.',
    },
  ]

  const features = [
    {
      title: 'AI Response Verification',
      description:
        'Analyzes AI-generated responses to help identify potentially inaccurate or unsupported information.',
    },
    {
      title: 'Confidence Scoring',
      description:
        'Provides a confidence score from 0–100% to communicate the reliability of the generated response.',
    },
    {
      title: 'Claim Breakdown',
      description:
        'Breaks responses into individual claims and categorizes them as verified, weak, or unverified.',
    },
    {
      title: 'Source Transparency',
      description:
        'Displays retrieved sources along with relevance scores to help users examine the supporting information.',
    },
    {
      title: 'Query History',
      description:
        'Stores previous queries and their verification results for future reference.',
    },
    {
      title: 'Dashboard Analytics',
      description:
        'Presents verification statistics, confidence trends, and claim distribution through visual charts.',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-12">

        {/* INTRODUCTION */}
        <section className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            About VeriGen AI
          </h1>

          <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground">
            VeriGen AI is an AI response verification platform designed
            to analyze generated answers, evaluate individual claims,
            and provide confidence scores with supporting source
            information.
          </p>
        </section>

        {/* SYSTEM WORKFLOW */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            How It Works
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {workflow.map((step, index) => (
              <div
                key={step.title}
                className="space-y-3 rounded-xl border border-border bg-card p-4 text-center transition-colors hover:border-primary/40"
              >
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary">
                  {index + 1}
                </div>

                <h3 className="font-semibold text-foreground">
                  {step.title}
                </h3>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* KEY FEATURES */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            Key Features
          </h2>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card
                key={feature.title}
                className="border-border bg-card transition-colors hover:border-primary/40"
              >
                <CardHeader>
                  <CardTitle className="text-base">
                    {feature.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* TECHNOLOGY STACK */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            Technology Stack
          </h2>

          <Card className="border-border bg-card">
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {techStack.map((tech) => (
                  <div
                    key={tech}
                    className="rounded-lg border border-border bg-secondary/50 px-3 py-3 text-center text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
                  >
                    {tech}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ARCHITECTURE */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            Architecture Overview
          </h2>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-lg">
                Application Architecture
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-6 text-sm text-muted-foreground">

              <div>
                <h4 className="mb-2 font-semibold text-foreground">
                  Frontend
                </h4>
                <p className="leading-relaxed">
                  Built with Next.js, React, and TypeScript. The frontend
                  provides the user interface for submitting queries,
                  viewing verification results, and accessing dashboard
                  analytics and query history.
                </p>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-foreground">
                  Backend
                </h4>
                <p className="leading-relaxed">
                  Built using Python and FastAPI. The backend handles
                  application requests, authentication, response
                  processing, and communication with the database.
                </p>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-foreground">
                  Database
                </h4>
                <p className="leading-relaxed">
                  MySQL is used for persistent data storage, including
                  application records and query-related information.
                </p>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-foreground">
                  API Integration
                </h4>
                <p className="leading-relaxed">
                  Axios is used for communication between the frontend
                  and backend APIs. Requests include credentials for
                  session-based authentication.
                </p>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-foreground">
                  Authentication
                </h4>
                <p className="leading-relaxed">
                  The application uses server-side sessions with an
                  HttpOnly authentication cookie. Protected routes
                  verify the user's session through the backend before
                  displaying authenticated pages.
                </p>
              </div>

            </CardContent>
          </Card>
        </section>

        {/* DEVELOPMENT HIGHLIGHTS */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            Development Highlights
          </h2>

          <Card className="border-border bg-card">
            <CardContent className="space-y-4 pt-6 text-sm text-muted-foreground">

              <p>
                <strong className="text-foreground">
                  Modular Architecture:
                </strong>{' '}
                Reusable components keep the frontend organized and
                maintainable.
              </p>

              <p>
                <strong className="text-foreground">
                  Type Safety:
                </strong>{' '}
                TypeScript provides structured types for frontend
                components and application data.
              </p>

              <p>
                <strong className="text-foreground">
                  Session Management:
                </strong>{' '}
                Server-side session validation protects authenticated
                application routes.
              </p>

              <p>
                <strong className="text-foreground">
                  Responsive Interface:
                </strong>{' '}
                Tailwind CSS is used to create an interface that adapts
                to different screen sizes.
              </p>

              <p>
                <strong className="text-foreground">
                  Data Visualization:
                </strong>{' '}
                Recharts is used to present verification statistics
                and trends through interactive charts.
              </p>

            </CardContent>
          </Card>
        </section>

      </div>
    </div>
  )
}
