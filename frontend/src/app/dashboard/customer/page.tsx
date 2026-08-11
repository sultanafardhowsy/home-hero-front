import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function CustomerDashboard() {
  return (
    <div className="p-8 space-y-8 min-h-screen bg-slate-50">
      <div className="flex items-center space-x-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back, John!</h1>
          <p className="text-muted-foreground">Manage your home service bookings.</p>
        </div>
      </div>
      
      <Separator />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Past Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saved Providers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">5</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium">Plumbing Repair</p>
                <p className="text-xs text-muted-foreground">Tomorrow, 10:00 AM</p>
              </div>
              <Badge variant="outline" className="text-amber-600 border-amber-600 bg-amber-50">Pending</Badge>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium">Home Cleaning</p>
                <p className="text-xs text-muted-foreground">Aug 1, 2026</p>
              </div>
              <Badge variant="default" className="bg-green-600 hover:bg-green-700">Completed</Badge>
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recommended Services</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarFallback className="bg-blue-100 text-blue-600">⚡</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">Electrical Inspection</p>
                <p className="text-xs text-muted-foreground">Keep your home safe.</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarFallback className="bg-emerald-100 text-emerald-600">🌿</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">Lawn Mowing</p>
                <p className="text-xs text-muted-foreground">Top rated professionals.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
