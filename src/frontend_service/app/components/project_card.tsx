import { Link } from "react-router";
import moment from "moment";
import { Calendar, Layers } from "lucide-react";

interface ProjectCardProps {
    project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
    return (
        <Link to={`/projects/${project.id}`} className="flex flex-col border border-border cursor-pointer hover:shadow-lg hover:drop-shadow-switch-background rounded-lg px-4 py-4 gap-4">
            <div className="flex items-center gap-2">
                <div className="text-balance text-lg hover:underline">{project.name}</div>
                <div className="grow"></div>
            </div>
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm text-foreground">
                    <Layers className="w-4 h-4" />
                    <span>{project.apps_count}</span>
                    <span className="text-muted-foreground">{project.apps_count === 1 ? "app" : "apps"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground">
                    <Calendar className="w-4 h-4" />
                    <span>Created {moment(project.created_at).fromNow()}</span>
                </div>
            </div>
        </Link>
    )
}