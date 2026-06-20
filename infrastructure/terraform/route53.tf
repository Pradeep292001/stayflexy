resource "aws_route53_zone" "primary" {
  name = "smartflexi.com"

  tags = {
    Environment = var.environment
  }
}

# --- GeoDNS Routing Records ---

# Default routing to US-East (Virginia)
resource "aws_route53_record" "api_default" {
  zone_id = aws_route53_zone.primary.zone_id
  name    = "api.smartflexi.com"
  type    = "A"

  geolocation_routing_policy {
    country = "*"
  }

  set_identifier = "default-us-east"
  alias {
    name                   = aws_eks_cluster.main.endpoint # Primary EKS endpoint
    zone_id                = "Z35SXDOTRQ7X7K" # Route 53 canonical EKS ELB hosted zone id (sample)
    evaluate_target_health = true
  }
}

# European GeoDNS Routing
resource "aws_route53_record" "api_europe" {
  zone_id = aws_route53_zone.primary.zone_id
  name    = "api.smartflexi.com"
  type    = "A"

  geolocation_routing_policy {
    continent = "EU"
  }

  set_identifier = "eu-west"
  alias {
    name                   = "eu-eks-endpoint.smartflexi.com" # European regional endpoint
    zone_id                = "Z1LNEY5Z585AFB" # EU regional ELB Hosted Zone ID
    evaluate_target_health = true
  }
}

# India GeoDNS Routing
resource "aws_route53_record" "api_india" {
  zone_id = aws_route53_zone.primary.zone_id
  name    = "api.smartflexi.com"
  type    = "A"

  geolocation_routing_policy {
    country = "IN"
  }

  set_identifier = "ap-south"
  alias {
    name                   = "in-eks-endpoint.smartflexi.com" # India regional endpoint
    zone_id                = "Z2F56UZL2M1ACC" # India regional ELB Hosted Zone ID
    evaluate_target_health = true
  }
}

# Singapore & Southeast Asia GeoDNS Routing
resource "aws_route53_record" "api_singapore" {
  zone_id = aws_route53_zone.primary.zone_id
  name    = "api.smartflexi.com"
  type    = "A"

  geolocation_routing_policy {
    country = "SG"
  }

  set_identifier = "ap-southeast"
  alias {
    name                   = "sg-eks-endpoint.smartflexi.com" # Singapore regional endpoint
    zone_id                = "Z3F56UZL2M2ACC" # Singapore regional ELB Hosted Zone ID
    evaluate_target_health = true
  }
}

# --- Latency-Based Routing Backup Records ---

resource "aws_route53_record" "api_latency_us_east" {
  zone_id = aws_route53_zone.primary.zone_id
  name    = "api-latency.smartflexi.com"
  type    = "A"

  latency_routing_policy {
    region = "us-east-1"
  }

  set_identifier = "latency-us-east"
  alias {
    name                   = aws_eks_cluster.main.endpoint
    zone_id                = "Z35SXDOTRQ7X7K"
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "api_latency_us_west" {
  zone_id = aws_route53_zone.primary.zone_id
  name    = "api-latency.smartflexi.com"
  type    = "A"

  latency_routing_policy {
    region = "us-west-2"
  }

  set_identifier = "latency-us-west"
  alias {
    name                   = "uswest-eks-endpoint.smartflexi.com"
    zone_id                = "Z35SXDOTRQ7X7K"
    evaluate_target_health = true
  }
}
